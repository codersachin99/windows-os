import {createRoot} from "react-dom/client";
import {useRef,useState} from "react";
import {WordpadEditor,type WordpadEditorHandle} from "../../../packages/apps/wordpad/src/WordpadEditor";
import {DEFAULT_WORDPAD_SELECTION} from "../../../packages/apps/wordpad/src/selection";
import {WordpadRibbon} from "../../../packages/apps/wordpad/src/WordpadRibbon";
import type {SourceWordpadMarkup} from "../../../packages/apps/wordpad/src/markup";

/** Dev-only test fixture; never part of the production app registry. */
export function mountWordpadEditorFixture(){
  const host=document.createElement("div");
  host.style.cssText="position:fixed;inset:0;z-index:2147483647;background:white;display:flex;flex-direction:column";
  document.body.append(host);
  function Fixture(){
    const editor=useRef<WordpadEditorHandle>(null);
  const [selection,setSelection]=useState(DEFAULT_WORDPAD_SELECTION);
    const [value,setValue]=useState<SourceWordpadMarkup>({html:"",omitted:false});
    const [loaded,setLoaded]=useState(false);
    const [readOnly,setReadOnly]=useState(false);
    return <>
      <div>
        <button onClick={()=>{
          const result=editor.current?.load('<p>Alpha Beta</p><script>window.wordpadEditorRan=true</script>');
          if(result)setValue(result);
          setLoaded(true);
        }}>Load fixture</button>
        <button onClick={()=>{
          const result=editor.current?.load('<p style="text-align: center; line-height: 1.5; margin-bottom: 0px"><strong><span style="font-family: Georgia; font-size: 18pt">Alpha</span></strong> Beta</p><ol class="wordpad__editor-list" style="list-style-type: upper-roman"><li><p style="margin-bottom: 13px">Gamma</p></li></ol>');
          if(result)setValue(result);
          setLoaded(true);
        }}>Load formatted fixture</button>
        <button onClick={()=>editor.current?.command("bold")}>Bold selection</button>
        <button onClick={()=>editor.current?.command("italic")}>Italic selection</button>
        <button onClick={()=>editor.current?.insertText(" inserted")}>Insert text</button>
        <button onClick={()=>setReadOnly(value=>!value)}>Toggle read only</button>
        <span data-test-wordpad-loaded={loaded?"yes":"no"} />
      </div>
      <WordpadRibbon selection={selection} theme="winvista" editor={editor.current} disabled={readOnly}/>
      <WordpadEditor onSelectionChange={setSelection} ref={editor} readOnly={readOnly} onChange={setValue}/>
      <output data-test-wordpad-snapshot="" data-omitted={String(value.omitted)}>{value.html}</output>
    </>;
  }
  createRoot(host).render(<Fixture/>);
}
