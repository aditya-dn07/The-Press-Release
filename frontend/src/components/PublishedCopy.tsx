import RichCopy from "./RichCopy";
import type {Copy} from "@/lib/content";
export default function PublishedCopy({value}:{value:Copy}){
  return <div className="managed-copy">
    <RichCopy images={value.images} text={value.body} rich={value.bodyRich}/>
    {value.groups.map((group,i)=><section key={i}>
      <h2>{group.name}</h2>
      {group.questions.map((q,n)=><details key={n}><summary>{q.question}</summary><RichCopy images={value.images} text={q.answer} rich={q.answerRich}/></details>)}
    </section>)}
  </div>;
}
