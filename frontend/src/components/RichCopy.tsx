import {renderRich, type Rich, type Profile, type Figure} from "../../../backend/src/releases/format";
import {renderBody} from "../../../backend/src/releases/format";

export default function RichCopy({text,rich,profile="page",images}:{text:string;rich?:Rich|null;profile?:Profile;images?:Figure[]}) {
  if(!rich&&profile!=="story")return <div className="plain-copy">{text}</div>;
  return <div className="rich-copy" dangerouslySetInnerHTML={{__html:rich?renderRich(rich,images,profile):renderBody(text)}}/>;
}
