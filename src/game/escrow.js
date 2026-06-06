const { query } = require('../db/index');

const PLATFORM_FEE = parseFloat(process.env.PLATFORM_FEE) || 0.10;

async function lockBet(matchId, playerAId, playerBId, betAmount) {
  const fee = betAmount * PLATFORM_FEE;
  await query(
    `UPDATE matches SET status='active', started_at=NOW(),
     platform_fee=$1 WHERE id=$2`,
    [fee, matchId]
  );
  // خصم الرهان من كلا اللاعبين
  await query('UPDATE users SET brn_balance = brn_balance - $1 WHERE id = $2', [betAmount, playerAId]);
  await query('UPDATE users SET brn_balance = brn_balance - $1 WHERE id = $2', [betAmount, playerBId]);
}

async function settleMatch(matchId, winnerId, loserId, betAmount) {
  const fee = betAmount * PLATFORM_FEE;
  const winnerPrize = (betAmount * 2) - fee;

  // أعطِ الفائز المكسب
  await query('UPDATE users SET brn_balance = brn_balance + $1, total_wins = total_wins + 1 WHERE id = $2',
    [winnerPrize, winnerId]);

  // سجّل خسارة الخاسر
  await query('UPDATE users SET total_losses = total_losses + 1 WHERE id = $1', [loserId]);

  // أغلق المباراة
  await query(
    `UPDATE matches SET status='finished', winner_id=$1, ended_at=NOW() WHERE id=$2`,
    [winnerId, matchId]
  );

  // سجّل المعاملات
  await query(
    `INSERT INTO transactions (user_id, match_id, type, amount) VALUES ($1,$2,'win',$3)`,
    [winnerId, matchId, winnerPrize]
  );

  console.log(`💰 Match ${matchId} settled — Winner gets ${winnerPrize} BRN, Platform takes ${fee} BRN`);
  return { winnerPrize, fee };
}

module.exports = { lockBet, settleMatch };
