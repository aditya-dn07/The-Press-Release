import type {Copy} from "@/lib/content";
export default function PublishedCopy({value}:{value:Copy}){
  return <div className="managed-copy">
    <div className="plain-copy">{value.body}</div>
    {value.groups.map((group,i)=><section key={i}>
      <h2>{group.name}</h2>
      {group.questions.map((q,n)=><details key={n}><summary>{q.question}</summary><p className="plain-copy">{q.answer}</p></details>)}
    </section>)}
  </div>;
}
