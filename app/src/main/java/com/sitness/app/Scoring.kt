package com.sitness.app

import android.content.Context

/** What a finished break earned, ready to hand to the reward screen. */
class BreakResult(
    val xp: Int,
    val lines: ArrayList<String>,   // "label|value"
    val levelBefore: Int,
    val goalHit: Boolean,
    val badges: ArrayList<Gamification.Unlock>
)

object Scoring {

    /** What one finished break is worth before multipliers: getting up, the exercise, and the glass of water. */
    const val BASE_XP = 10 + 5 + 5

    /**
     * Applies a completed break to the stats and returns what it earned. Every finished break counts,
     * however quick, and includes a glass of water. Called once, when the user taps Done.
     */
    fun commit(
        c: Context,
        elapsedSeconds: Int,
        exerciseId: String
    ): BreakResult {

        val levelBefore = Gamification.levelFor(StatsStore.xp(c))

        val lines = ArrayList<String>()

        val base = BASE_XP
        lines.add("Break completed|+10")
        lines.add("Exercised|+5")
        lines.add("Glass of water|+5")

        val combo = StatsStore.combo(c) + 1
        val cm = Gamification.comboMultiplier(combo)
        val dm = Gamification.difficultyMultiplier(c)
        var earned = Math.round(base * cm * dm).toInt()

        if (cm > 1.0) lines.add("Combo x$combo|x${String.format("%.1f", cm)}")
        if (dm != 1.0) lines.add("Difficulty|x$dm")

        StatsStore.recordCompleted(c, elapsedSeconds, exerciseId, earned)

        var goalHit = false
        val today = StatsStore.today(c)
        if (today.completed >= Prefs.dailyGoal(c) && !today.goalMet) {
            StatsStore.markGoalMet(c)
            val streak = StatsStore.streak(c)
            val streakXp = Gamification.streakBonus(streak)
            val milestoneXp = Gamification.milestoneBonus(streak)
            val bonus = Gamification.GOAL_BONUS + streakXp + milestoneXp
            StatsStore.addXp(c, bonus)
            earned += bonus
            goalHit = true
            lines.add("Daily goal reached|+${Gamification.GOAL_BONUS}")
            if (streakXp > 0) lines.add("Streak · $streak day${if (streak > 1) "s" else ""}|+$streakXp")
            if (milestoneXp > 0) lines.add("Streak milestone · $streak days|+$milestoneXp")
        }

        val badges = Gamification.evaluate(c)
        badges.forEach {
            earned += it.xp
            lines.add("${it.title}|+${it.xp}")
        }

        return BreakResult(earned, lines, levelBefore, goalHit, ArrayList(badges))
    }
}
