"use client";
import {useFormStatus} from "react-dom";
import {saveCampaign} from "./actions";
function Controls({enabled,writable}:{enabled:boolean;writable:boolean}){
 const {pending}=useFormStatus();
 return <><button type="submit" name="operation" value="toggle" className="cp-toggle" disabled={!writable||pending} aria-label={enabled?"Kampanyayı durdur":"Kampanyayı etkinleştir"}><span aria-hidden="true" className={"cp-switch"+(enabled?" on":"")}/>{enabled?"Durdur":"Etkinleştir"}</button><button type="submit" name="operation" value="delete" className="cp-delete" disabled={!writable||pending} onClick={e=>{if(!window.confirm("Bu kampanyayı silmek istediğinizden emin misiniz?"))e.preventDefault();}}>Sil</button></>;
}
export default function CampaignControls({id,enabled,version,writable}:{id:string;enabled:boolean;version:string;writable:boolean}){
 return <form action={saveCampaign} className="cp-card-controls"><input type="hidden" name="id" value={id}/><input type="hidden" name="version" value={version}/><Controls enabled={enabled} writable={writable}/></form>;
}

