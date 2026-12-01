import {FormField} from './FormField'

export function FormSection({title,fields,values,fieldErrs,onClearError,onDirty}){
 return <fieldset className="fsec">
  {title&&<legend className="ftitle">{title}</legend>}
  <div className="grid">
   {fields.map(f=><FormField key={f.k} field={f} defaultValue={values[f.k]} error={fieldErrs[f.k]} onClearError={onClearError} onDirty={onDirty}/>)}
  </div>
 </fieldset>
}
