import { useEffect, useLayoutEffect, useRef, useState, type KeyboardEvent } from "react";
import { measureVistaToolbarPosition, sourceToolbarClippingFrame } from "./sourceVistaToolbarPosition";
import type { SourceOrganizeCommand, SourceOrganizeItem } from "./sourceOrganizeMenu";

interface SourceOrganizeMenuProps {
  items: readonly SourceOrganizeItem[];
  disabled?: boolean;
  artwork?: Partial<Record<SourceOrganizeCommand,string>>;
  onCommand: (command: SourceOrganizeCommand) => void;
}

/** Original Computer's Organize toolbar menu with keyboard and outside-dismiss.
 * We do not fabricate any action for source-disabled commands.
 */
export function SourceOrganizeMenu({ items, onCommand, artwork, disabled = false }: SourceOrganizeMenuProps) {
  const [open, setOpen] = useState(false);
  const [position, setPosition] = useState({left:0,top:0});
  const root = useRef<HTMLDivElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const menu = useRef<HTMLDivElement>(null);

  // Original menus open at logical start. Measure the real skin and
  // clamp the scrollable command list to the visible glass frame/viewport.
  useLayoutEffect(() => {
    const popup=menu.current,anchor=trigger.current;
    if(!open||disabled||!popup||!anchor)return;
    const place=()=>{
      setPosition(measureVistaToolbarPosition(popup,anchor,sourceToolbarClippingFrame(anchor),"start",true));
    };
    place();
    let pending=0;
    const resize=()=>{
      window.cancelAnimationFrame(pending);
      pending=window.requestAnimationFrame(place);
    };
    window.addEventListener("resize",resize);
    return ()=>{
      window.removeEventListener("resize",resize);
      window.cancelAnimationFrame(pending);
    };
  },[open,disabled]);

  useEffect(() => {
    if (!open) return;
    const dismiss = (event: PointerEvent) => {
      if (event.target instanceof Node && !root.current?.contains(event.target)) {
        setOpen(false);
      }
    };
    const escape = (event: globalThis.KeyboardEvent) => {
      if (event.key === "Escape") {
        event.preventDefault();
        setOpen(false);
        trigger.current?.focus();
      }
    };
    document.addEventListener("pointerdown", dismiss);
    document.addEventListener("keydown", escape);
    // Disabled menu entries remain visible; focus the first available action.
    menu.current?.querySelector<HTMLButtonElement>(
      'button[role="menuitem"]:not(:disabled)'
    )?.focus();
    return () => {
      document.removeEventListener("pointerdown", dismiss);
      document.removeEventListener("keydown", escape);
    };
  }, [open]);

  const show = () => {
    if (disabled) return;
    if (open) { setOpen(false); return; }
    setPosition({left:0,top:0});
    setOpen(true);
  };
  const keydown = (event: KeyboardEvent<HTMLDivElement>) => {
    if (event.key === "Tab") { setOpen(false); return; }
    if (!["ArrowDown","ArrowUp","Home","End"].includes(event.key)) return;
    event.preventDefault();
    event.stopPropagation();
    const eligible = Array.from(menu.current?.querySelectorAll<HTMLButtonElement>(
      'button[role="menuitem"]:not(:disabled)'
    ) ?? []);
    if (!eligible.length) return;
    const active = eligible.indexOf(document.activeElement as HTMLButtonElement);
    const next = event.key === "Home" ? 0 :
      event.key === "End" ? eligible.length - 1 :
      event.key === "ArrowDown" ? (active + 1) % eligible.length :
      (active + eligible.length - 1) % eligible.length;
    eligible[next]?.focus();
  };
  return <div className="explorer-organize" ref={root} data-test-explorer-organize="">
    <button ref={trigger} type="button" aria-haspopup="menu"
      aria-expanded={open&&!disabled} disabled={disabled} onClick={show}>
      Organize <span aria-hidden="true" className="explorer-organize__caret">▾</span>
    </button>
    {open && !disabled && <div ref={menu} role="menu" aria-label="Organize"
      className="explorer-organize__menu"
      style={{left:position.left,top:position.top}} onKeyDown={keydown}>
      {items.map(item =>
        <div key={item.id} className="explorer-organize__item">
          <button type="button" role="menuitem" disabled={!item.enabled}
            onClick={() => { setOpen(false); onCommand(item.id); }}>
            {artwork?.[item.id] && <img className="explorer-organize__icon"
              src={artwork[item.id]} alt="" aria-hidden="true" />}
            {item.label}
          </button>
          {item.dividerAfter && <div className="explorer-organize__separator"
            role="separator" />}
        </div>)}
    </div>}
  </div>;
}
