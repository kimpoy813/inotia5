/**
 * Pointer-down controls act immediately, including a second combat finger.
 * Opening a modal can make the original button inert before pointer-up. Its
 * compatibility click must not land on a newly mounted dialogue choice.
 *
 * Suppress only that pointer's click, never keyboard/assistive activation or a
 * new contact. Keep the guard across lost capture until the original contact
 * ends; remove every listener on click, cancellation, new contact or timeout.
 */
export function suppressActivationClick(doc:Document,pointerId:number){
  let timer:ReturnType<typeof setTimeout>|undefined
  const cleanup=()=>{
    clearTimeout(timer)
    doc.removeEventListener('click',click,true)
    doc.removeEventListener('pointerdown',next,true)
    doc.removeEventListener('pointerup',up,true)
    doc.removeEventListener('pointercancel',cancel,true)
    doc.defaultView?.removeEventListener('blur',blur)
  }
  const expire=()=>{clearTimeout(timer);timer=setTimeout(cleanup,800)}
  const click=(event:MouseEvent)=>{
    // Modern click events carry the pointer id. detail=0 belongs to keyboards
    // and assistive technology and must remain available without a delay.
    if(event.detail===0||!('pointerId' in event)||event.pointerId!==pointerId)return
    event.preventDefault();event.stopImmediatePropagation();cleanup()
  }
  const next=(event:PointerEvent)=>{if(event.pointerId===pointerId)cleanup()}
  const up=(event:PointerEvent)=>{if(event.pointerId===pointerId)expire()}
  const cancel=(event:PointerEvent)=>{if(event.pointerId===pointerId)cleanup()}
  const blur=()=>expire()
  doc.addEventListener('click',click,true)
  doc.addEventListener('pointerdown',next,true)
  doc.addEventListener('pointerup',up,true)
  doc.addEventListener('pointercancel',cancel,true)
  doc.defaultView?.addEventListener('blur',blur)
  // Defensive cleanup if the browser loses the entire contact/window sequence.
  timer=setTimeout(cleanup,60000)
}
