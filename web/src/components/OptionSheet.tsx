import { Popup } from 'antd-mobile'

export interface SheetOption { label: string; value: string; swatch?: string; fontFamily?: string }

/**
 * A list that slides up from the bottom to pick one option: tap a choice and it is saved and the
 * sheet closes. No wheel, no Confirm. Cancel (or a tap outside) closes it without a change.
 * Modelled on Songbook's OptionSheet.
 */
export function OptionSheet({ visible, title, options, value, onPick, onClose }: {
  visible: boolean
  title: string
  options: SheetOption[]
  value: string
  onPick: (v: string) => void
  onClose: () => void
}) {
  return (
    <Popup visible={visible} onMaskClick={onClose} onClose={onClose} bodyClassName="option-sheet">
      <div className="option-sheet-head">
        <button className="option-sheet-cancel" onClick={onClose}>Cancel</button>
        <div className="option-sheet-title">{title}</div>
        <span className="option-sheet-spacer" />
      </div>
      <div className="option-sheet-list" role="listbox" aria-label={title}>
        {options.map(o => {
          const on = o.value === value
          return (
            <button key={o.value} role="option" aria-selected={on}
              className={'option-sheet-item' + (on ? ' on' : '')}
              style={o.fontFamily ? { fontFamily: o.fontFamily } : undefined}
              onClick={() => { onPick(o.value); onClose() }}>
              {o.swatch && <span className="option-sheet-swatch" style={{ background: o.swatch }} />}
              {o.label}
            </button>
          )
        })}
      </div>
    </Popup>
  )
}
