package com.sitness.app

import org.junit.Assert.assertEquals
import org.junit.Assert.assertTrue
import org.junit.Test

class GamificationTest {

    @Test fun aBreakIsWorthTwentyBeforeMultipliers() {
        // 10 for the break, 5 for the exercise, 5 for the glass of water every break now includes.
        assertEquals(20, Scoring.BASE_XP)
    }

    @Test fun levelThresholdsMatchTheReadme() {
        assertEquals(listOf(0, 100, 300, 600, 1000, 1500), (1..6).map { Gamification.xpForLevel(it) })
    }

    @Test fun levelForSitsOnTheBoundaries() {
        assertEquals(1, Gamification.levelFor(0))
        assertEquals(1, Gamification.levelFor(99))
        assertEquals(2, Gamification.levelFor(100))
        assertEquals(2, Gamification.levelFor(299))
        assertEquals(3, Gamification.levelFor(300))
    }

    @Test fun progressReportsPositionInsideTheLevel() {
        assertEquals(Triple(2, 50, 200), Gamification.progress(150))
    }

    @Test fun comboAddsATenthPerBreakAndCapsAtTwo() {
        assertEquals(1.0, Gamification.comboMultiplier(0), 1e-9)
        assertEquals(1.0, Gamification.comboMultiplier(1), 1e-9)
        assertEquals(1.1, Gamification.comboMultiplier(2), 1e-9)
        assertEquals(2.0, Gamification.comboMultiplier(11), 1e-9)
        assertEquals(2.0, Gamification.comboMultiplier(50), 1e-9)
    }

    @Test fun streakBonusGrowsFivePerDayAndCapsAtTwentyDays() {
        assertEquals(0, Gamification.streakBonus(0))
        assertEquals(5, Gamification.streakBonus(1))
        assertEquals(60, Gamification.streakBonus(12))
        assertEquals(100, Gamification.streakBonus(20))
        assertEquals(100, Gamification.streakBonus(200))
    }

    @Test fun milestonesPayOnlyOnTheExactDay() {
        assertEquals(listOf(0, 100, 0, 300, 0, 1000, 0),
            listOf(6, 7, 8, 30, 31, 100, 101).map { Gamification.milestoneBonus(it) })
    }

    @Test fun titlesRunFromDeskDwellerToPerpetual() {
        assertEquals("Desk Dweller", Gamification.title(1))
        assertEquals("Fidgeter", Gamification.title(3))
        assertEquals("Perpetual", Gamification.title(40))
    }

    @Test fun everyBadgeHasAUniqueId() {
        assertEquals(8, Gamification.CATALOG.size)
        assertEquals(8, Gamification.CATALOG.map { it.id }.toSet().size)
        assertTrue("water badge retired", Gamification.CATALOG.none { it.id == "water" })
    }

    @Test fun badgeLaddersClimb() {
        Gamification.CATALOG.forEach { b -> assertEquals(b.id, b.targets.sorted().distinct(), b.targets) }
        assertEquals(listOf(10, 20, 50, 100, 500, 1000), Gamification.byId("ten")!!.targets)
        assertEquals(listOf("first", "rounded"), Gamification.CATALOG.filter { !it.tiered }.map { it.id })
    }

    @Test fun tierCountsTheTargetsReached() {
        val t = listOf(10, 20, 50, 100, 500, 1000)
        assertEquals(listOf(0, 1, 1, 2, 3, 5, 6, 6), listOf(0, 10, 19, 20, 50, 999, 1000, 5000).map { Gamification.tierFor(it, t) })
    }

    @Test fun tierXpDoublesFromFifty() {
        assertEquals(listOf(50, 100, 200, 400, 800, 1600), (1..6).map { Gamification.tierXp(it) })
    }

    @Test fun romanNumeralsForTiers() {
        assertEquals(listOf("I", "II", "III", "IV", "V", "VI"), (1..6).map { Gamification.roman(it) })
    }
}
