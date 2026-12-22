package com.sitness.app

import android.content.Context
import org.json.JSONArray
import org.json.JSONObject

/**
 * The break in progress, kept natively so the web page can be destroyed, reloaded or rotated
 * without losing it. Stages run break -> reward and are persisted, so even process death resumes
 * where the user was. A break is one step: pick (or accept) an exercise, move, drink a glass, tap
 * Done. There is no timer to run down; the time on screen is only counted towards the minutes stat,
 * up to the break length.
 */
object BreakSession {

    const val STAGE_BREAK = "break"
    const val STAGE_REWARD = "reward"

    /** Written by older versions, which had a separate water step; it is now the same as the break. */
    private const val LEGACY_STAGE_WATER = "water"

    private const val K_STAGE = "bs_stage"
    private const val K_EXERCISE = "bs_exercise"
    private const val K_TOTAL = "bs_total_ms"       // the most time one break counts
    private const val K_STARTED = "bs_started_wall"  // when the screen opened (for going stale)
    private const val K_RUN_AT = "bs_run_at_wall"    // when "Let's go!" was tapped; 0 = not yet
    private const val K_SECONDS = "bs_seconds"
    private const val K_REWARD = "bs_reward_json"
    private const val K_SUGGESTED = "bs_suggested"  // "<exercise id>|<wall ms>"

    /** A suggestion older than this is not the one for the break that is due now. */
    private const val SUGGESTION_MS = 3 * 60 * 60_000L

    /** A break abandoned for this long is dropped rather than resumed. */
    private const val STALE_MS = 60 * 60_000L

    private fun sp(c: Context) = Prefs.sp(c)

    fun stage(c: Context): String =
        (sp(c).getString(K_STAGE, "") ?: "").let { if (it == LEGACY_STAGE_WATER) STAGE_BREAK else it }
    fun flow(c: Context): String = stage(c).ifEmpty { "idle" }
    fun exerciseId(c: Context): String = sp(c).getString(K_EXERCISE, Exercises.ALL[0].id) ?: Exercises.ALL[0].id
    fun totalMs(c: Context): Long = sp(c).getLong(K_TOTAL, 0L)

    /** True once the user has tapped "Let's go!"; the circle only fills from then on. */
    fun isRunning(c: Context): Boolean = sp(c).getLong(K_RUN_AT, 0L) != 0L

    /** Time since "Let's go!", capped at the break length; 0 until it is tapped. */
    fun elapsedMs(c: Context): Long {
        val at = sp(c).getLong(K_RUN_AT, 0L)
        if (at == 0L) return 0L
        return (System.currentTimeMillis() - at).coerceIn(0L, totalMs(c))
    }

    /** "Let's go!": the user is getting up, so the timer starts. Does nothing twice. */
    fun go(c: Context) {
        if (stage(c) != STAGE_BREAK || isRunning(c)) return
        sp(c).edit().putLong(K_RUN_AT, System.currentTimeMillis()).apply()
    }

    /**
     * The exercise on offer for the break that is due. It is chosen once and remembered, so the
     * reminder and the break screen it opens agree, and so a nudge repeats the same suggestion.
     */
    fun suggestion(c: Context): String {
        val p = sp(c)
        val parts = p.getString(K_SUGGESTED, null)?.split('|')
        if (parts != null && parts.size == 2) {
            val at = parts[1].toLongOrNull() ?: 0L
            if (Exercises.byId(parts[0]) != null && System.currentTimeMillis() - at < SUGGESTION_MS) return parts[0]
        }
        val id = Exercises.ALL[Exercises.suggest(c)].id
        p.edit().putString(K_SUGGESTED, "$id|${System.currentTimeMillis()}").apply()
        return id
    }

    fun forgetSuggestion(c: Context) = sp(c).edit().remove(K_SUGGESTED).apply()

    /**
     * Opens a break. Idempotent: if a fresh break is already under way (the page reloaded, or the
     * notification was tapped twice) it carries on instead of starting over.
     */
    fun start(c: Context, manual: Boolean) {
        val now = System.currentTimeMillis()
        val p = sp(c)
        val current = stage(c)
        val fresh = now - p.getLong(K_STARTED, 0L) < STALE_MS
        if (current == STAGE_BREAK && fresh) return

        // A break the user starts by hand is a new one, unless a reminder is already waiting for it.
        if (manual && p.getLong(Prefs.PENDING_SINCE, 0L) == 0L) StatsStore.recordScheduled(c)

        p.edit()
            .putString(K_STAGE, STAGE_BREAK)
            .putString(K_EXERCISE, suggestion(c))
            .putLong(K_TOTAL, Prefs.breakMinutes(c) * 60_000L)
            .putLong(K_STARTED, now)
            .putLong(K_RUN_AT, 0L)
            .remove(K_SUGGESTED)       // used up: the next break gets a fresh one
            .remove(K_REWARD)
            .apply()
    }

    /** Drops a break that has been sitting for over an hour, so an old one is never scored today. */
    fun expireStale(c: Context) {
        if (stage(c) == STAGE_BREAK &&
            System.currentTimeMillis() - sp(c).getLong(K_STARTED, 0L) >= STALE_MS
        ) clear(c)
    }

    fun setExercise(c: Context, id: String) {
        if (stage(c) == STAGE_BREAK && Exercises.byId(id) != null) sp(c).edit().putString(K_EXERCISE, id).apply()
    }

    /** Done: scores the break (a glass of water is part of every break) and moves to the reward. */
    fun finish(c: Context): String {
        if (stage(c) != STAGE_BREAK) return stage(c)
        sp(c).edit().putInt(K_SECONDS, (elapsedMs(c) / 1000L).toInt()).apply()
        AlarmScheduler.resolvePending(c)
        commit(c)
        return STAGE_REWARD
    }

    fun skip(c: Context) {
        if (stage(c) != STAGE_BREAK) return
        StatsStore.recordSkipped(c)
        AlarmScheduler.resolvePending(c)
        clear(c)
    }

    /**
     * Scores the break. Refuses to run twice for the same break, so a double tap cannot pay out twice.
     */
    private fun commit(c: Context): JSONObject {
        if (stage(c) != STAGE_BREAK) throw IllegalStateException("No break is waiting to be scored")
        val p = sp(c)
        val exercise = exerciseId(c)
        val seconds = p.getInt(K_SECONDS, 0)

        val r = Scoring.commit(c, seconds, exercise)
        val json = JSONObject()
            .put("xp", r.xp)
            .put("lines", JSONArray(r.lines))
            .put("levelBefore", r.levelBefore)
            .put("goalHit", r.goalHit)
            .put("badges", JSONArray(r.badges.map {
                // Everything the splash shows, fixed now so it reads the same if the page reloads.
                JSONObject().put("id", it.badge.id).put("title", it.title).put("tier", it.tier)
                    .put("tiered", it.badge.tiered).put("xp", it.xp)
                    .put("achieved", it.achieved).put("next", it.next ?: JSONObject.NULL)
            }))
            .put("elapsed", seconds)
            .put("exerciseId", exercise)

        p.edit().putString(K_STAGE, STAGE_REWARD).putString(K_REWARD, json.toString()).apply()
        return json
    }

    fun reward(c: Context): JSONObject? =
        sp(c).getString(K_REWARD, null)?.let { runCatching { JSONObject(it) }.getOrNull() }

    fun closeReward(c: Context) {
        if (stage(c) == STAGE_REWARD) clear(c)
    }

    fun clear(c: Context) {
        sp(c).edit()
            .remove(K_STAGE).remove(K_EXERCISE).remove(K_TOTAL)
            .remove(K_STARTED).remove(K_RUN_AT).remove(K_SECONDS).remove(K_REWARD).remove(K_SUGGESTED)
            // Left by older versions (timer and bonus), cleaned up with the rest.
            .remove("bs_banked_ms").remove("bs_run_rt").remove("bs_full")
            .apply()
    }
}
