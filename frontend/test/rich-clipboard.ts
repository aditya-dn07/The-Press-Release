import type {Locator} from "@playwright/test";

export async function pasteHTML(editor:Locator,markup:string){
  await editor.focus();
  await editor.evaluate((target,html)=>{
    const clipboardData=new DataTransfer();
    clipboardData.setData("text/html",html);
    target.dispatchEvent(new ClipboardEvent("paste",{bubbles:true,cancelable:true,clipboardData}));
  },markup);
}
