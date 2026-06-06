const { query } = require('../db/index');
const { lockBet, settleMatch } = require('./escrow');

const waitingPlayers = new Map(); // betAmount -> player
const activeMatches = new Map();  // matchId -> {playerA, playerB, scores, questions}

async function handle(ws, msg, wss) {
  switch (msg.type) {

    case 'find_match': {
      const { userId, username, betAmount } = msg;
      ws.userId = userId;
      ws.username = username;
      ws.betAmount = betAmount;

      const waiting = waitingPlayers.get(betAmount);

      if (waiting && waiting.userId !== userId) {
        // وُجد منافس — ابدأ المباراة
        waitingPlayers.delete(betAmount);
        const questions = await getRandomQuestions(5);
        const matchResult = await query(
          `INSERT INTO matches (player_a, player_b, bet_amount, platform_fee, status)
           VALUES ($1,$2,$3,$4,'active') RETURNING id`,
          [waiting.userId, userId, betAmount, betAmount * 0.10]
        );
        const matchId = matchResult.rows[0].id;
        await lockBet(matchId, waiting.userId, userId, betAmount);

        const matchData = {
          matchId, questions, currentQ: 0,
          playerA: { ws: waiting.ws, userId: waiting.userId, username: waiting.username, score: 0 },
          playerB: { ws, userId, username, score: 0 }
        };
        activeMatches.set(matchId, matchData);

        const matchInfo = { type: 'match_found', matchId, questions, betAmount };
        waiting.ws.send(JSON.stringify({ ...matchInfo, opponent: username }));
        ws.send(JSON.stringify({ ...matchInfo, opponent: waiting.username }));

      } else {
        // انتظر منافس
        waitingPlayers.set(betAmount, { ws, userId, username, betAmount });
        ws.send(JSON.stringify({ type: 'waiting', message: 'Looking for opponent...' }));
      }
      break;
    }

    case 'answer': {
      const { matchId, questionId, answer, userId } = msg;
      const match = activeMatches.get(matchId);
      if (!match) return;

      const question = match.questions.find(q => q.id === questionId);
      const isCorrect = question && question.correct_option === answer;

      const player = match.playerA.userId === userId ? match.playerA : match.playerB;
      const opponent = match.playerA.userId === userId ? match.playerB : match.playerA;

      if (isCorrect) player.score++;

      await query(
        `INSERT INTO match_answers (match_id, player_id, question_id, answer, is_correct)
         VALUES ($1,$2,$3,$4,$5)`,
        [matchId, userId, questionId, answer, isCorrect]
      );

      player.ws.send(JSON.stringify({ type: 'answer_result', isCorrect, score: player.score }));
      opponent.ws.send(JSON.stringify({ type: 'opponent_answered', opponentScore: player.score }));

      // تحقق من نهاية المباراة
      const allAnswered = await checkMatchComplete(matchId, match);
      if (allAnswered) await finishMatch(matchId, match);
      break;
    }
  }
}

async function checkMatchComplete(matchId, match) {
  const result = await query(
    `SELECT COUNT(*) FROM match_answers WHERE match_id=$1`, [matchId]
  );
  return parseInt(result.rows[0].count) >= match.questions.length * 2;
}

async function finishMatch(matchId, match) {
  const { playerA, playerB } = match;
  const winnerId = playerA.score >= playerB.score ? playerA.userId : playerB.userId;
  const loserId = winnerId === playerA.userId ? playerB.userId : playerA.userId;
  const betAmount = (await query('SELECT bet_amount FROM matches WHERE id=$1', [matchId])).rows[0].bet_amount;

  const { winnerPrize, fee } = await settleMatch(matchId, winnerId, loserId, parseFloat(betAmount));

  const result = {
    type: 'match_over',
    winnerId,
    scoreA: playerA.score,
    scoreB: playerB.score,
    prize: winnerPrize,
    platformFee: fee
  };

  playerA.ws.send(JSON.stringify(result));
  playerB.ws.send(JSON.stringify(result));
  activeMatches.delete(matchId);
}

async function getRandomQuestions(n) {
  const result = await query(
    `SELECT id, question_en, option_a, option_b, option_c, option_d, correct_option, category
     FROM questions ORDER BY RANDOM() LIMIT $1`, [n]
  );
  return result.rows;
}

function disconnect(ws) {
  waitingPlayers.forEach((player, key) => {
    if (player.ws === ws) waitingPlayers.delete(key);
  });
}

module.exports = { handle, disconnect };
