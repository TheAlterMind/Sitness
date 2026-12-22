import { Popup } from 'antd-mobile'

const ITEMS: { term: string; text: string }[] = [
  { term: 'The big ring', text: 'Fills as your next break gets closer. When it is full, it is time to move.' },
  { term: 'A break', text: 'When the ring is full you get a reminder with an exercise to try. Get up, do it, drink a glass of water. Tap Let\'s go!, put the phone down, and a circle fills while you move. The break counts by itself when it is full.' },
  { term: 'The small counter', text: 'Breaks so far today. It fills towards your daily goal: one break for every break time in your schedule.' },
  { term: 'XP and levels', text: 'Every finished break earns XP, a glass of water included. Levels get further apart as you go, and each has a title.' },
  { term: 'Combo', text: 'Breaks in a row. Each one adds 10% more XP, up to double. Skipping or ignoring a break resets it; snoozing does not.' },
  { term: 'Streak', text: 'Days in a row you reach your daily goal. Grace days mean one bad day does not wipe it, and days your schedule is off cannot break it.' },
]

/** A short explanation of the game terms, for someone who has just installed the app. */
export function HelpSheet({ visible, onClose }: { visible: boolean; onClose: () => void }) {
  return (
    <Popup visible={visible} onMaskClick={onClose} bodyStyle={{ borderTopLeftRadius: 16, borderTopRightRadius: 16 }}>
      <div className="help-sheet" role="dialog" aria-label="How it works">
        <div className="help-title">How it works</div>
        <div className="help-items">
          {ITEMS.map(i => (
            <div className="help-item" key={i.term}>
              <div className="help-term">{i.term}</div>
              <div className="help-text">{i.text}</div>
            </div>
          ))}
        </div>
        <div className="help-foot">
          <button className="help-close" onClick={onClose}>Got it</button>
        </div>
      </div>
    </Popup>
  )
}
