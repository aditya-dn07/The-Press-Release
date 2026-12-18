import {useId} from "react";
import Icon from "./Icon";
import FieldLabel from "./FieldLabel";

export default function PasswordInput({name="password",autoComplete,minLength=1,help,visible,onToggle}:{name?:string;autoComplete:string;minLength?:number;help?:string;visible:boolean;onToggle?:()=>void}){
  const id=useId();
  return <div className="auth-password-field">
    <label htmlFor={id}><FieldLabel>Password</FieldLabel></label>
    <div className="auth-password-control">
      <input id={id} name={name} type={visible?"text":"password"} required minLength={minLength} maxLength={256} autoComplete={autoComplete} autoCapitalize="none" spellCheck={false} aria-describedby={help?id+"-help":undefined}/>
      {onToggle&&<button type="button" className="auth-password-toggle" aria-label={visible?"Hide password":"Show password"} aria-controls={id} aria-pressed={visible} onClick={onToggle}><Icon name={visible?"eye-off":"eye"}/></button>}
    </div>
    {help&&<span className="auth-field-help" id={id+"-help"}>{help}</span>}
  </div>;
}
