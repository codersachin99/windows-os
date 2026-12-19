import {describe,it,expect} from "vitest";
import {renderToStaticMarkup} from "react-dom/server";
import {SourceScrollbar} from "./SourceScrollbar";
import {sourceScrollbarMetrics} from "./sourceScrollbarModel";
describe("source scrollbar control",()=>{
  it("renders vertical arrows and proportional accessible thumb",()=>{
    const html=renderToStaticMarkup(<SourceScrollbar orientation="vertical"
      metrics={sourceScrollbarMetrics(100,400,150)} controlsId="pane"
      onOffset={()=>{}} onCommand={()=>{}}/>);
    expect(html).toContain('data-test-scrollbar="vertical"');
    expect(html).toContain('aria-label="Scroll up"');
    expect(html).toContain('aria-label="Scroll down"');
    expect(html).toContain('role="scrollbar"');
    expect(html).toContain('aria-controls="pane"');
    expect(html).toContain('aria-valuenow="150"');
    expect(html).toContain('height:25%;top:37.5%');
  });
  it("renders horizontal physical thumb and controls",()=>{
    const html=renderToStaticMarkup(<SourceScrollbar orientation="horizontal"
      metrics={sourceScrollbarMetrics(100,400,300)} controlsId="pane"
      onOffset={()=>{}} onCommand={()=>{}}/>);
    expect(html).toContain('aria-orientation="horizontal"');
    expect(html).toContain('aria-label="Scroll left"');
    expect(html).toContain('aria-label="Scroll right"');
    expect(html).toContain('width:25%;left:75%');
  });
});
