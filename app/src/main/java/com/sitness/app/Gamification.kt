package com.sitness.app

import android.content.Context

/**
 * A badge climbs a ladder of [targets]; each one reached is a tier ("Getting Loose II").
 * A badge with a single target is a one-off and shows no tier number.
 * [achieved] words a reached target ("20 breaks finished"), [next] the one to aim for ("50 breaks").
 */
class Badge(
    val id: String,
    val name: String,
    val targets: List<Int>,
    val achieved: (Int) -> String,
    val next: (Int) -> String,
    val metric: (Context) -> Int
) {
    val tiered get() = targets.size > 1
}

object Gamification {

    /** Cumulative XP to reach a level: 50 * (L-1) * L → 0, 100, 300, 600, 1000... */
    fun xpForLevel(level: Int) = 50 * (level - 1) * level

    fun levelFor(xp: Int): Int {
        var l = 1
        while (xpForLevel(l + 1) <= xp && l < 200) l++
        return l
    }

    /** level, xp into this level, xp span of this level */
    fun progress(xp: Int): Triple<Int, Int, Int> {
        val l = levelFor(xp)
        val floor = xpForLevel(l)
        val ceil = xpForLevel(l + 1)
        return Triple(l, xp - floor, ceil - floor)
    }

    fun title(level: Int): String = when {
        level < 2 -> "Desk Dweller"
        level < 4 -> "Fidgeter"
        level < 7 -> "Stretcher"
        level < 11 -> "Mover"
        level < 16 -> "Strider"
        level < 22 -> "Pacer"
        level < 30 -> "Kinetic"
        level < 40 -> "Relentless"
        else -> "Perpetual"
    }

    fun difficultyMultiplier(c: Context): Double = when (Prefs.difficulty(c)) {
        "casual" -> 0.8
        "hardcore" -> 1.3
        else -> 1.0
    }

    fun comboMultiplier(combo: Int): Double =
        (1.0 + 0.1 * (combo - 1).coerceAtLeast(0)).coerceAtMost(2.0)

    const val GOAL_BONUS = 50

    /** Extra XP per day of the streak, added to the goal bonus, and the most it can add. */
    const val STREAK_STEP = 5
    const val STREAK_BONUS_CAP = 100       // reached at a 20-day streak: 50 + 100 = 150 in all

    /** The streak part of the daily goal bonus. [streakDays] counts the day just completed. */
    fun streakBonus(streakDays: Int): Int =
        (STREAK_STEP * streakDays.coerceAtLeast(0)).coerceAtMost(STREAK_BONUS_CAP)

    /** One-off reward for reaching exactly this many days in a row; 0 for every other length. */
    fun milestoneBonus(streakDays: Int): Int = when (streakDays) {
        7 -> 100
        30 -> 300
        100 -> 1000
        else -> 0
    }

    // ---------- badges ----------

    /** XP for reaching a tier: 50, 100, 200, 400, 800, 1600. A one-off badge pays the first step. */
    fun tierXp(tier: Int): Int = 50 shl (tier - 1).coerceIn(0, 10)

    /** How many of [targets] [value] has reached (0 = none yet). */
    fun tierFor(value: Int, targets: List<Int>): Int = targets.count { value >= it }

    fun roman(n: Int): String = listOf("", "I", "II", "III", "IV", "V", "VI", "VII", "VIII", "IX", "X").getOrElse(n) { n.toString() }

    val CATALOG: List<Badge> = listOf(
        Badge("first", "Ice Breaker", listOf(1), { "Your first break" }, { "Finish your first break" }) { StatsStore.totalBreaks(it) },
        Badge("ten", "Getting Loose", listOf(10, 20, 50, 100, 500, 1000), { "$it breaks finished" }, { "$it breaks" }) { StatsStore.totalBreaks(it) },
        Badge("combo5", "On a Roll", listOf(5, 10, 20, 50), { "$it breaks back to back" }, { "$it back to back" }) { StatsStore.bestCombo(it) },
        Badge("streak3", "On Track", listOf(3, 7, 14, 30, 100), { "Goal hit $it days running" }, { "$it days running" }) { StatsStore.longestStreak(it) },
        Badge("water", "Well Watered", listOf(1, 5, 10, 30, 100), { if (it == 1) "Water goal hit" else "Water goal hit on $it days" }, { if (it == 1) "1 day at your water goal" else "$it days at your water goal" }) { StatsStore.waterDays(it) },
        Badge("perfect", "Clean Sheet", listOf(1, 5, 10, 30, 100), { if (it == 1) "A day with every break taken" else "$it days with every break taken" }, { if (it == 1) "1 perfect day" else "$it perfect days" }) { StatsStore.perfectDays(it) },
        Badge("hour", "In Motion", listOf(60, 300, 600, 1500, 3000), { "$it minutes of breaks" }, { "$it minutes" }) { StatsStore.totalSeconds(it) / 60 },
        Badge("rounded", "Well Rounded", listOf(Exercises.IDS.size), { "Tried all ${Exercises.IDS.size} exercises" }, { "Try all ${Exercises.IDS.size} exercises" }) { c -> Exercises.IDS.count { StatsStore.totalCount(c, it) > 0 } },
        Badge("floorbadge", "Flat Out", listOf(10, 20, 50, 100), { "On the floor $it times" }, { "$it times on the floor" }) { StatsStore.totalCount(it, "floor") }
    )

    fun byId(id: String) = CATALOG.firstOrNull { it.id == id }

    /** One tier reached, as the reward screen and the splash show it. */
    class Unlock(val badge: Badge, val tier: Int, val xp: Int) {
        val title get() = if (badge.tiered) "${badge.name} ${roman(tier)}" else badge.name
        val achieved get() = badge.achieved(badge.targets[tier - 1])
        val next get() = badge.targets.getOrNull(tier)?.let { badge.next(it) }
    }

    /**
     * Counts today's water and perfect day (once each per day), re-checks every badge, pays the
     * XP for each tier newly reached and returns them, lowest first.
     */
    fun evaluate(c: Context): List<Unlock> {
        StatsStore.ensureBadgeTiers(c)
        val today = StatsStore.today(c)
        if (Prefs.waterGoal(c) > 0 && today.water >= Prefs.waterGoal(c)) StatsStore.countDayOnce(c, "waterHit", "waterDays")
        if (today.completed >= Prefs.dailyGoal(c) && today.skipped == 0 && today.missed == 0) StatsStore.countDayOnce(c, "perfectHit", "perfectDays")

        val out = ArrayList<Unlock>()
        CATALOG.forEach { b ->
            val have = StatsStore.badgeTier(c, b.id)
            val reach = tierFor(b.metric(c), b.targets)
            for (t in have + 1..reach) out.add(Unlock(b, t, tierXp(t)))
            if (reach > have) StatsStore.setBadgeTier(c, b.id, reach)
        }
        out.forEach { StatsStore.addXp(c, it.xp) }
        return out
    }
}
