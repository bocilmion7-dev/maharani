import {contentFields} from './content';
export function validateContent(input:Record<string,unknown>){
 return contentFields.map(([key])=>{const raw=input[key];if(typeof raw!=='string')throw Error('Konten tidak valid: '+key);const value=raw.trim();const required=['title','headline','cta'].includes(key);const max=key==='title'||key==='cta'?80:key==='headline'?180:3000;if(value.length>max||(required&&!value))throw Error('Panjang konten tidak valid: '+key);return {key,value};});
}
