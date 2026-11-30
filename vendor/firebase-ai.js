import{A as F,D as L,F as G,G as D,H as b,I as ve,L as $,M as v,N as ee,b as Ne,d as w,e as U,h as y,q as Z,r as Pe,s as Le,z as De}from"./chunk-IAI7VPSP.js";var Me="@firebase/ai",ie="3.1.0";var k="AI",mt="global",Et="firebasevertexai.googleapis.com",B="v1beta",xe=ie,Tt="gl-js",_t="hybrid",Rt=180*1e3,At="gemini-3.5-flash-lite";var d=class e extends Pe{constructor(t,n,s){let o=k,i=`${o}/${t}`,r=`${o}: ${n} (${i})`;super(t,r),this.code=t,this.customErrorData=s,Error.captureStackTrace&&Error.captureStackTrace(this,e),Object.setPrototypeOf(this,e.prototype),this.toString=()=>r}};var Ue=["user","model","function","system"];var Ve={HARM_SEVERITY_NEGLIGIBLE:"HARM_SEVERITY_NEGLIGIBLE",HARM_SEVERITY_LOW:"HARM_SEVERITY_LOW",HARM_SEVERITY_MEDIUM:"HARM_SEVERITY_MEDIUM",HARM_SEVERITY_HIGH:"HARM_SEVERITY_HIGH",HARM_SEVERITY_UNSUPPORTED:"HARM_SEVERITY_UNSUPPORTED"};var E={STOP:"STOP",MAX_TOKENS:"MAX_TOKENS",SAFETY:"SAFETY",RECITATION:"RECITATION",OTHER:"OTHER",BLOCKLIST:"BLOCKLIST",PROHIBITED_CONTENT:"PROHIBITED_CONTENT",SPII:"SPII",MALFORMED_FUNCTION_CALL:"MALFORMED_FUNCTION_CALL",IMAGE_SAFETY:"IMAGE_SAFETY",IMAGE_PROHIBITED_CONTENT:"IMAGE_PROHIBITED_CONTENT",IMAGE_OTHER:"IMAGE_OTHER",NO_IMAGE:"NO_IMAGE",IMAGE_RECITATION:"IMAGE_RECITATION",LANGUAGE:"LANGUAGE",UNEXPECTED_TOOL_CALL:"UNEXPECTED_TOOL_CALL",TOO_MANY_TOOL_CALLS:"TOO_MANY_TOOL_CALLS",MISSING_THOUGHT_SIGNATURE:"MISSING_THOUGHT_SIGNATURE",MALFORMED_RESPONSE:"MALFORMED_RESPONSE"};var _={PREFER_ON_DEVICE:"prefer_on_device",ONLY_ON_DEVICE:"only_on_device",ONLY_IN_CLOUD:"only_in_cloud",PREFER_IN_CLOUD:"prefer_in_cloud"},O={ON_DEVICE:"on_device",IN_CLOUD:"in_cloud"};var l={ERROR:"error",REQUEST_ERROR:"request-error",RESPONSE_ERROR:"response-error",FETCH_ERROR:"fetch-error",SESSION_CLOSED:"session-closed",INVALID_CONTENT:"invalid-content",API_NOT_ENABLED:"api-not-enabled",ALREADY_INITIALIZED:"already-initialized",INVALID_SCHEMA:"invalid-schema",NO_API_KEY:"no-api-key",NO_APP_ID:"no-app-id",NO_MODEL:"no-model",NO_PROJECT_ID:"no-project-id",PARSE_FAILED:"parse-failed",UNSUPPORTED:"unsupported"};var S={AGENT_PLATFORM:"AGENT_PLATFORM",GOOGLE_AI:"GOOGLE_AI"};var V=class{constructor(t){this.backendType=t}},N=class extends V{constructor(){super(S.GOOGLE_AI)}_getModelPath(t,n){return`/${B}/projects/${t}/${n}`}_getTemplatePath(t,n){return`/${B}/projects/${t}/templates/${n}`}},W=class extends V{constructor(t){super(S.AGENT_PLATFORM),this.location=mt,t&&(this.location=t)}_getModelPath(t,n){return`/${B}/projects/${t}/locations/${this.location}/${n}`}_getTemplatePath(t,n){return`/${B}/projects/${t}/locations/${this.location}/templates/${n}`}};function St(e){if(e instanceof N)return`${k}/googleai`;if(e instanceof W)return`${k}/agentplatform/${e.location}`;throw new d(l.ERROR,`Invalid backend: ${JSON.stringify(e.backendType)}`)}function wt(e){let t=e.split("/");if(t[0]!==k)throw new d(l.ERROR,`Invalid instance identifier, unknown prefix '${t[0]}'`);switch(t[1]){case"agentplatform":let s=t[2];if(!s)throw new d(l.ERROR,`Invalid instance identifier, unknown location '${e}'`);return new W(s);case"googleai":return new N;default:throw new d(l.ERROR,`Invalid instance identifier string: '${e}'`)}}var g=new G("@firebase/ai"),A;(function(e){e.UNAVAILABLE="unavailable",e.DOWNLOADABLE="downloadable",e.DOWNLOADING="downloading",e.AVAILABLE="available"})(A||(A={}));var We={type:"text",languages:["en"]},te=[We,{type:"image"}],ne=[We],Y=class e{constructor(t,n,s){this.languageModelProvider=t,this.mode=n,this.downloadPromise=null,this.onDeviceParams={createOptions:{expectedInputs:te,expectedOutputs:ne}},s&&(this.onDeviceParams=s,this.onDeviceParams.createOptions?(this.onDeviceParams.createOptions.expectedInputs||(this.onDeviceParams.createOptions.expectedInputs=te),this.onDeviceParams.createOptions.expectedOutputs||(this.onDeviceParams.createOptions.expectedOutputs=ne)):this.onDeviceParams.createOptions={expectedInputs:te,expectedOutputs:ne})}async isAvailable(t){if(!this.mode)return g.debug("On-device inference unavailable because mode is undefined."),!1;if(this.mode===_.ONLY_IN_CLOUD)return g.debug('On-device inference unavailable because mode is "only_in_cloud".'),!1;let n=await this.languageModelProvider?.availability(this.onDeviceParams.createOptions);if(this.mode===_.ONLY_ON_DEVICE){if(n===A.UNAVAILABLE)throw new d(l.API_NOT_ENABLED,"Local LanguageModel API not available in this environment.");if(n===A.DOWNLOADABLE||n===A.DOWNLOADING){g.debug("Waiting for download of LanguageModel to complete.");try{await this.downloadPromise}catch(s){throw new d(l.ERROR,s.message)}return!0}return!0}return n!==A.AVAILABLE?(g.debug(`On-device inference unavailable because availability is "${n}".`),!1):e.isOnDeviceRequest(t)?!0:(g.debug("On-device inference unavailable because request is incompatible."),!1)}async generateContent(t){let n=await this.createSession(),s=await Promise.all(t.contents.map(e.toLanguageModelMessage)),o=await n.prompt(s,this.onDeviceParams.promptOptions);return e.toResponse(o)}async generateContentStream(t){let n=await this.createSession(),s=await Promise.all(t.contents.map(e.toLanguageModelMessage)),o=n.promptStreaming(s,this.onDeviceParams.promptOptions);return e.toStreamResponse(o)}async countTokens(t){throw new d(l.REQUEST_ERROR,"Count Tokens is not yet available for on-device model.")}static isOnDeviceRequest(t){if(t.contents.length===0)return g.debug("Empty prompt rejected for on-device inference."),!1;for(let n of t.contents){if(n.parts.some(s=>"functionResponse"in s))return g.debug("Content with a function response part rejected for on-device inference."),!1;for(let s of n.parts)if("inlineData"in s&&s.inlineData&&e.SUPPORTED_MIME_TYPES.indexOf(s.inlineData.mimeType)===-1)return g.debug(`Unsupported mime type "${s.inlineData.mimeType}" rejected for on-device inference.`),!1}return!0}async downloadIfAvailable(t){let n=await this.languageModelProvider?.availability(this.onDeviceParams.createOptions);return(n===A.DOWNLOADABLE||n===A.DOWNLOADING)&&this.download(t),n}download(t){if(this.downloadPromise)return;let n={...this.onDeviceParams.createOptions};n&&!n.monitor&&t&&(n.monitor=s=>{s.addEventListener("downloadprogress",o=>{t(o.loaded)})}),this.downloadPromise=this.languageModelProvider?.create(n).finally(()=>{this.downloadPromise=null})}static async toLanguageModelMessage(t){let n=await Promise.all(t.parts.map(e.toLanguageModelMessageContent));return{role:e.toLanguageModelMessageRole(t.role),content:n}}static async toLanguageModelMessageContent(t){if("text"in t&&typeof t.text=="string")return{type:"text",value:t.text};if("inlineData"in t&&t.inlineData){let s=await(await fetch(`data:${t.inlineData.mimeType};base64,${t.inlineData.data}`)).blob();return{type:"image",value:await createImageBitmap(s)}}throw new d(l.REQUEST_ERROR,"Processing of this Part type is not currently supported.")}static toLanguageModelMessageRole(t){return t==="model"?"assistant":"user"}async createSession(){if(!this.languageModelProvider)throw new d(l.UNSUPPORTED,"Chrome AI requested for unsupported browser version.");let t=await this.languageModelProvider.create(this.onDeviceParams.createOptions);return this.oldSession&&this.oldSession.destroy(),this.oldSession=t,t}static toResponse(t){return{json:async()=>({candidates:[{content:{parts:[{text:t}]}}]})}}static toStreamResponse(t){let n=new TextEncoder;return{body:t.pipeThrough(new TransformStream({transform(s,o){let i=JSON.stringify({candidates:[{content:{role:"model",parts:[{text:s}]}}]});o.enqueue(n.encode(`data: ${i}

`))}}))}}};Y.SUPPORTED_MIME_TYPES=["image/jpeg","image/png"];function Ot(e,t,n){let o=(t||U()).LanguageModel;if(o&&e)return new Y(o,e,n)}var re=class{constructor(t,n,s,o,i){this.app=t,this.backend=n,this.chromeAdapterFactory=i;let r=o?.getImmediate({optional:!0}),a=s?.getImmediate({optional:!0});this.auth=a||null,this.appCheck=r||null}_delete(){return Promise.resolve()}set options(t){this._options=t}get options(){return this._options}};function Ct(e,{instanceIdentifier:t}){if(!t)throw new d(l.ERROR,"AIService instance identifier is undefined.");let n=wt(t),s=e.getProvider("app").getImmediate(),o=e.getProvider("auth-internal"),i=e.getProvider("app-check-internal");return new re(s,n,o,i,Ot)}function yt(e){if(e.app?.options?.apiKey)if(e.app?.options?.projectId){if(!e.app?.options?.appId)throw new d(l.NO_APP_ID,'The "appId" field is empty in the local Firebase config. Firebase AI requires this field to contain a valid app ID.')}else throw new d(l.NO_PROJECT_ID,'The "projectId" field is empty in the local Firebase config. Firebase AI requires this field to contain a valid project ID.');else throw new d(l.NO_API_KEY,'The "apiKey" field is empty in the local Firebase config. Firebase AI requires this field to contain a valid API key.');let t={apiKey:e.app.options.apiKey,project:e.app.options.projectId,appId:e.app.options.appId,automaticDataCollectionEnabled:e.app.automaticDataCollectionEnabled,backend:e.backend};if(ve(e.app)&&e.app.settings.appCheckToken){let n=e.app.settings.appCheckToken;t.getAppCheckToken=()=>Promise.resolve({token:n})}else e.appCheck&&(e.options?.useLimitedUseAppCheckTokens?t.getAppCheckToken=()=>e.appCheck.getLimitedUseToken():t.getAppCheckToken=()=>e.appCheck.getToken());return e.auth&&(t.getAuthToken=()=>e.auth.getToken()),t}var ae=class e{constructor(t,n){this._apiSettings=yt(t),this.model=e.normalizeModelName(n,this._apiSettings.backend.backendType)}static normalizeModelName(t,n){return n===S.GOOGLE_AI?e.normalizeGoogleAIModelName(t):e.normalizeVertexAIModelName(t)}static normalizeGoogleAIModelName(t){return`models/${t}`}static normalizeVertexAIModelName(t){let n;return t.includes("/")?t.startsWith("models/")?n=`publishers/google/${t}`:n=t:n=`publishers/google/models/${t}`,n}};var It="Timeout has expired.",se="AbortError",ce=class{constructor(t){this.params=t}toString(){let t=new URL(this.baseUrl);return t.pathname=this.pathname,t.search=this.queryParams.toString(),t.toString()}get pathname(){return this.params.templateId?`${this.params.apiSettings.backend._getTemplatePath(this.params.apiSettings.project,this.params.templateId)}:${this.params.task}`:`${this.params.apiSettings.backend._getModelPath(this.params.apiSettings.project,this.params.model)}:${this.params.task}`}get baseUrl(){return this.params.singleRequestOptions?.baseUrl??`https://${Et}`}get queryParams(){let t=new URLSearchParams;return this.params.stream&&t.set("alt","sse"),t}};function bt(e){let t=[];return t.push(`${Tt}/${xe}`),t.push(`fire/${xe}`),(e.params.apiSettings.inferenceMode===_.PREFER_ON_DEVICE||e.params.apiSettings.inferenceMode===_.PREFER_IN_CLOUD)&&t.push(_t),t.join(" ")}async function kt(e){let t=new Headers;if(t.append("Content-Type","application/json"),t.append("x-goog-api-client",bt(e)),t.append("x-goog-api-key",e.params.apiSettings.apiKey),e.params.apiSettings.automaticDataCollectionEnabled&&t.append("X-Firebase-Appid",e.params.apiSettings.appId),e.params.apiSettings.getAppCheckToken){let n=await e.params.apiSettings.getAppCheckToken();n&&(t.append("X-Firebase-AppCheck",n.token),n.error&&g.warn(`Unable to obtain a valid App Check token: ${n.error.message}`))}if(e.params.apiSettings.getAuthToken){let n=await e.params.apiSettings.getAuthToken();n&&t.append("Authorization",`Firebase ${n.accessToken}`)}return t}async function pe(e,t){let n=new ce(e),s,o=e.singleRequestOptions?.signal,i=e.singleRequestOptions?.timeout!=null&&e.singleRequestOptions.timeout>=0?e.singleRequestOptions.timeout:Rt,r=new AbortController,a=setTimeout(()=>{r.abort(new DOMException(It,se)),g.debug(`Aborting request to ${n} due to timeout (${i}ms)`)},i),c=AbortSignal.any(o?[o,r.signal]:[r.signal]);if(o&&o.aborted)throw clearTimeout(a),new DOMException(o.reason??"Aborted externally before fetch",se);try{let u={method:"POST",headers:await kt(n),signal:c,body:t};if(s=await fetch(n.toString(),u),!s.ok){let p="",h;try{let T=await s.json();p=T.error.message,T.error.details&&(p+=` ${JSON.stringify(T.error.details)}`,h=T.error.details)}catch{}throw s.status===403&&h&&h.some(T=>T.reason==="SERVICE_DISABLED")&&h.some(T=>T.links?.[0]?.description.includes("Google developers console API activation"))?new d(l.API_NOT_ENABLED,`The Firebase AI SDK requires the Firebase AI API ('firebasevertexai.googleapis.com') to be enabled in your Firebase project. Enable this API by visiting the Firebase Console at https://console.firebase.google.com/project/${n.params.apiSettings.project}/ailogic/ and clicking "Get started". If you enabled this API recently, wait a few minutes for the action to propagate to our systems and then retry.`,{status:s.status,statusText:s.statusText,errorDetails:h}):new d(l.FETCH_ERROR,`Error fetching from ${n}: [${s.status} ${s.statusText}] ${p}`,{status:s.status,statusText:s.statusText,errorDetails:h})}}catch(u){let p=u;throw u.code!==l.FETCH_ERROR&&u.code!==l.API_NOT_ENABLED&&u instanceof Error&&u.name!==se&&(p=new d(l.ERROR,`Error fetching from ${n.toString()}: ${u.message}`),p.stack=u.stack),p}finally{clearTimeout(a)}return s}function H(e){if(e.candidates&&e.candidates.length>0){if(e.candidates.length>1&&g.warn(`This response had ${e.candidates.length} candidates. Returning text from the first candidate only. Access response.candidates directly to use the other candidates.`),je(e.candidates[0]))throw new d(l.RESPONSE_ERROR,`Response error: ${I(e)}. Response body stored in error.response`,{response:e});return!0}else return!1}function R(e){return"type"in e&&e.type?e:e.text!==void 0?{...e,type:"text"}:e.inlineData!==void 0?{...e,type:"inlineData"}:e.functionCall!==void 0?{...e,type:"functionCall"}:e.functionResponse!==void 0?{...e,type:"functionResponse"}:e.fileData!==void 0?{...e,type:"fileData"}:e.executableCode!==void 0?{...e,type:"executableCode"}:e.codeExecutionResult!==void 0?{...e,type:"codeExecutionResult"}:e}function j(e,t=O.IN_CLOUD){if(e.candidates?.[0]&&!e.candidates[0].hasOwnProperty("index")&&(e.candidates[0].index=0),e.candidates)for(let s of e.candidates)s.content?.parts&&(s.content.parts=s.content.parts.map(R));let n=Nt(e);return n.inferenceSource=t,n}function Nt(e){return e.text=()=>{if(H(e))return Fe(e,t=>!("thought"in t&&t.thought));if(e.promptFeedback)throw new d(l.RESPONSE_ERROR,`Text not available. ${I(e)}`,{response:e});return""},e.thoughtSummary=()=>{if(H(e)){let t=Fe(e,n=>!!("thought"in n&&n.thought));return t===""?void 0:t}else if(e.promptFeedback)throw new d(l.RESPONSE_ERROR,`Thought summary not available. ${I(e)}`,{response:e})},e.inlineDataParts=()=>{if(H(e))return Pt(e);if(e.promptFeedback)throw new d(l.RESPONSE_ERROR,`Data not available. ${I(e)}`,{response:e})},e.functionCalls=()=>{if(H(e))return Ye(e);if(e.promptFeedback)throw new d(l.RESPONSE_ERROR,`Function call not available. ${I(e)}`,{response:e})},e}function Fe(e,t){let n=[];if(e.candidates?.[0].content?.parts)for(let s of e.candidates?.[0].content?.parts){let o=R(s);o.type==="text"&&t(o)&&n.push(o.text)}return n.length>0?n.join(""):""}function Ye(e){if(!e)return;let t=[];if(e.candidates?.[0].content?.parts)for(let n of e.candidates?.[0].content?.parts){let s=R(n);s.type==="functionCall"&&t.push(s.functionCall)}if(t.length>0)return t}function Pt(e){let t=[];if(e.candidates?.[0].content?.parts)for(let n of e.candidates?.[0].content?.parts){let s=R(n);s.type==="inlineData"&&t.push(s)}if(t.length>0)return t}var Lt=[E.RECITATION,E.SAFETY,E.BLOCKLIST,E.PROHIBITED_CONTENT,E.SPII,E.MALFORMED_FUNCTION_CALL,E.IMAGE_SAFETY,E.IMAGE_PROHIBITED_CONTENT,E.IMAGE_OTHER,E.NO_IMAGE,E.IMAGE_RECITATION,E.LANGUAGE,E.UNEXPECTED_TOOL_CALL,E.TOO_MANY_TOOL_CALLS,E.MISSING_THOUGHT_SIGNATURE,E.MALFORMED_RESPONSE];function je(e){return!!e.finishReason&&Lt.some(t=>t===e.finishReason)}function I(e){let t="";if((!e.candidates||e.candidates.length===0)&&e.promptFeedback)t+="Response was blocked",e.promptFeedback?.blockReason&&(t+=` due to ${e.promptFeedback.blockReason}`),e.promptFeedback?.blockReasonMessage&&(t+=`: ${e.promptFeedback.blockReasonMessage}`);else if(e.candidates?.[0]){let n=e.candidates[0];je(n)&&(t+=`Candidate was blocked due to ${n.finishReason}`,n.finishMessage&&(t+=`: ${n.finishMessage}`))}return t}function he(e){if(e!=null){if(typeof e=="string")return{role:"system",parts:[{type:"text",text:e}]};if(e.type==="text"||"text"in e&&typeof e.text=="string")return{role:"system",parts:[w(R(e))]};if(e.parts){let t=e.parts.map(n=>w(R(n)));return e.role?{...e,parts:t}:{role:"system",parts:t}}}}function M(e){let t=[];if(typeof e=="string")t=[{type:"text",text:e}];else for(let n of e)typeof n=="string"?t.push({type:"text",text:n}):t.push(w(R(n)));return Dt(t)}function Dt(e){let t={role:"user",parts:[]},n=!1,s=!1;for(let o of e)o.type==="functionResponse"||"functionResponse"in o?s=!0:n=!0,t.parts.push(o);if(n&&s)throw new d(l.INVALID_CONTENT,"Within a single message, FunctionResponse cannot be mixed with other type of Part in the request for sending chat message.");if(!n&&!s)throw new d(l.INVALID_CONTENT,"No Content is provided for sending chat message.");return t}function oe(e){let t;if(e.contents){let n=e;t={...n,contents:n.contents.map(s=>({...s,parts:s.parts?s.parts.map(R):[]}))}}else t={contents:[M(e)]};return e.systemInstruction&&(t.systemInstruction=he(e.systemInstruction)),t}function vt(e){return e.parts&&Array.isArray(e.parts)?{...e,parts:e.parts.map(fe)}:e}function fe(e){let t;if("type"in e){let{type:n,...s}=e;t=s}else t=e;return t.functionResponse&&(t={...t,functionResponse:vt(t.functionResponse)}),t}function ge(e){return e.parts?{...e,parts:e.parts.map(fe)}:e}function Ke(e){return e==null||typeof e=="string"?e:"parts"in e&&Array.isArray(e.parts)?ge(e):fe(e)}function qe(e){let t={...e};return t.contents&&(t.contents=t.contents.map(ge)),t.systemInstruction&&(t.systemInstruction=Ke(t.systemInstruction)),t}function Mt(e){let t={...e};return t.contents&&(t.contents=t.contents.map(ge)),t.systemInstruction&&(t.systemInstruction=Ke(t.systemInstruction)),t}function Je(e){if(e.safetySettings?.forEach(t=>{if(t.method)throw new d(l.UNSUPPORTED,"SafetySetting.method is not supported in the the Gemini Developer API. Please remove this property.")}),e.generationConfig?.topK){let t=Math.round(e.generationConfig.topK);t!==e.generationConfig.topK&&(g.warn("topK in GenerationConfig has been rounded to the nearest integer to match the format for requests to the Gemini Developer API."),e.generationConfig.topK=t)}return e}function me(e){return{candidates:e.candidates?Ut(e.candidates):void 0,promptFeedback:e.promptFeedback?Ft(e.promptFeedback):void 0,usageMetadata:e.usageMetadata}}function xt(e,t){return{generateContentRequest:{model:t,...e}}}function Ut(e){let t=[],n;return t&&e.forEach(s=>{let o;if(s.citationMetadata&&(o={citations:s.citationMetadata.citationSources}),s.safetyRatings&&(n=s.safetyRatings.map(r=>({...r,severity:r.severity??Ve.HARM_SEVERITY_UNSUPPORTED,probabilityScore:r.probabilityScore??0,severityScore:r.severityScore??0}))),s.content?.parts?.some(r=>"videoMetadata"in r&&r.videoMetadata))throw new d(l.UNSUPPORTED,"Part.videoMetadata is not supported in the Gemini Developer API. Please remove this property.");let i={index:s.index,content:s.content,finishReason:s.finishReason,finishMessage:s.finishMessage,safetyRatings:n,citationMetadata:o,groundingMetadata:s.groundingMetadata,urlContextMetadata:s.urlContextMetadata};t.push(i)}),t}function Ft(e){let t=[];return(e.safetyRatings??[]).forEach(s=>{t.push({category:s.category,probability:s.probability,severity:s.severity??Ve.HARM_SEVERITY_UNSUPPORTED,probabilityScore:s.probabilityScore??0,severityScore:s.severityScore??0,blocked:s.blocked})}),{blockReason:e.blockReason,safetyRatings:t,blockReasonMessage:e.blockReasonMessage}}var Ge=/^data\: (.*)(?:\n\n|\r\r|\r\n\r\n)/;async function Gt(e,t,n){let s=e.body.pipeThrough(new TextDecoderStream("utf8",{fatal:!0})),o=Vt(s),[i,r]=o.tee(),{response:a,firstValue:c}=await $t(r,t,n);return{stream:Bt(i,t,n),response:a,firstValue:c}}async function $t(e,t,n){let[s,o]=e.tee(),i=s.getReader(),{value:r}=await i.read();return{firstValue:r,response:Ht(o,t,n)}}async function Ht(e,t,n){let s=[],o=e.getReader();for(;;){let{done:i,value:r}=await o.read();if(i){let a=Wt(s);return t.backend.backendType===S.GOOGLE_AI&&(a=me(a)),j(a,n)}s.push(r)}}async function*Bt(e,t,n){let s=e.getReader();for(;;){let{value:o,done:i}=await s.read();if(i)break;let r;t.backend.backendType===S.GOOGLE_AI?r=j(me(o),n):r=j(o,n);let a=r.candidates?.[0];!a?.content?.parts&&!a?.finishReason&&!a?.citationMetadata&&!a?.urlContextMetadata||(yield r)}}function Vt(e){let t=e.getReader();return new ReadableStream({start(s){let o="";return i();function i(){return t.read().then(({value:r,done:a})=>{if(a){if(o.trim()){s.error(new d(l.PARSE_FAILED,"Failed to parse stream"));return}s.close();return}o+=r;let c=o.match(Ge),u;for(;c;){try{u=JSON.parse(c[1])}catch{s.error(new d(l.PARSE_FAILED,`Error parsing JSON response: "${c[1]}`));return}s.enqueue(u),o=o.substring(c[0].length),c=o.match(Ge)}return i()})}}})}function Wt(e){let n={promptFeedback:e[e.length-1]?.promptFeedback};for(let s of e)if(s.candidates)for(let o of s.candidates){let i=o.index||0;n.candidates||(n.candidates=[]),n.candidates[i]||(n.candidates[i]={index:o.index}),n.candidates[i].citationMetadata=o.citationMetadata,n.candidates[i].finishReason=o.finishReason,n.candidates[i].finishMessage=o.finishMessage,n.candidates[i].safetyRatings=o.safetyRatings,n.candidates[i].groundingMetadata=o.groundingMetadata;let r=o.urlContextMetadata;if(typeof r=="object"&&r!==null&&Object.keys(r).length>0&&(n.candidates[i].urlContextMetadata=r),o.content){if(!o.content.parts)continue;n.candidates[i].content||(n.candidates[i].content={role:o.content.role||"user",parts:[]});for(let a of o.content.parts){if("text"in a&&a.text==="")continue;if(Object.keys(a).length===0)throw new d(l.INVALID_CONTENT,"Part should have at least one property, but there are none. This is likely caused by a malformed response from the backend.");let c=R({...a});Object.keys(c).length>0&&n.candidates[i].content.parts.push(c)}}}return n}var Yt=[l.FETCH_ERROR,l.ERROR,l.API_NOT_ENABLED];async function ze(e,t,n,s){if(!t)return{response:await s(),inferenceSource:O.IN_CLOUD};switch(t.mode){case _.ONLY_ON_DEVICE:if(await t.isAvailable(e))return{response:await n(),inferenceSource:O.ON_DEVICE};throw new d(l.UNSUPPORTED,"Inference mode is ONLY_ON_DEVICE, but an on-device model is not available.");case _.ONLY_IN_CLOUD:return{response:await s(),inferenceSource:O.IN_CLOUD};case _.PREFER_IN_CLOUD:try{return{response:await s(),inferenceSource:O.IN_CLOUD}}catch(o){if(o instanceof d&&Yt.includes(o.code)&&await t.isAvailable(e))return{response:await n(),inferenceSource:O.ON_DEVICE};throw o}case _.PREFER_ON_DEVICE:return await t.isAvailable(e)?{response:await n(),inferenceSource:O.ON_DEVICE}:{response:await s(),inferenceSource:O.IN_CLOUD};default:throw new d(l.ERROR,`Unexpected infererence mode: ${t.mode}`)}}async function jt(e,t,n,s){return n=qe(n),e.backend.backendType===S.GOOGLE_AI&&(n=Je(n)),pe({task:"streamGenerateContent",model:t,apiSettings:e,stream:!0,singleRequestOptions:s},JSON.stringify(n))}async function Xe(e,t,n,s,o){let i=await ze(n,s,()=>s.generateContentStream(n),()=>jt(e,t,n,o));return Gt(i.response,e,i.inferenceSource)}async function Kt(e,t,n,s){return n=qe(n),e.backend.backendType===S.GOOGLE_AI&&(n=Je(n)),pe({model:t,task:"generateContent",apiSettings:e,stream:!1,singleRequestOptions:s},JSON.stringify(n))}async function Qe(e,t,n,s,o){let i=await ze(n,s,()=>s.generateContent(n),()=>Kt(e,t,n,o)),r=await qt(i.response,e);return{response:j(r,i.inferenceSource)}}async function qt(e,t){let n=await e.json();return t.backend.backendType===S.GOOGLE_AI?me(n):n}var $e="SILENT_ERROR",He=10,le=class{constructor(t,n,s){this.params=n,this.requestOptions=s,this._history=[],this._sendPromise=Promise.resolve(),this._apiSettings=t}async getHistory(){return await this._sendPromise,w(this._history).map(t=>({...t,parts:t.parts?t.parts.map(R):[]}))}async _sendMessage(t,n){let s={};await this._sendPromise;let o=[];return this._sendPromise=this._sendPromise.then(async()=>{let i,r=0,a=this.requestOptions?.maxSequentialFunctionCalls??He;do{let c;if(i){r++;let h=await this._callFunctionsAsNeeded(i);c=M(h)}else c=M(t);let u=this._formatRequest(c,[...o]);o.push(c);let p=await this._callGenerateContent(u,n);if(p)if(s=p,i=this._getCallableFunctionCalls(p.response),p.response.candidates&&p.response.candidates.length>0){let h={parts:p.response.candidates?.[0].content.parts||[],role:p.response.candidates?.[0].content.role||"model"};o.push(w(h))}else{let h=I(p.response);h&&g.warn(`sendMessage() was unsuccessful. ${h}. Inspect response object for details.`)}else i=void 0}while(i&&r<a);i&&r>=a&&g.warn(`Automatic function calling exceeded the limit of ${a} function calls. Returning last model response.`)}),await this._sendPromise,this._history=this._history.concat(o),s}async _sendMessageStream(t,n){await this._sendPromise;let s=[],i=(async()=>{let r,a=0,c=this.requestOptions?.maxSequentialFunctionCalls??He,u;do{let p;if(r){a++;let T=await this._callFunctionsAsNeeded(r);p=M(T)}else p=M(t);let h=this._formatRequest(p,[...s]);if(s.push(p),u=await this._callGenerateContentStream(h,n),r=this._getCallableFunctionCalls(u.firstValue),r&&u.firstValue&&u.firstValue.candidates&&u.firstValue.candidates.length>0){let T={...u.firstValue.candidates[0].content};T.role||(T.role="model"),s.push(T)}}while(r&&a<c);return r&&a>=c&&g.warn(`Automatic function calling exceeded the limit of ${c} function calls. Returning last model response.`),{stream:u.stream,response:u.response}})();return this._sendPromise=this._sendPromise.then(async()=>i).catch(r=>{throw new Error($e)}).then(r=>r.response).then(r=>{if(r.candidates&&r.candidates.length>0){this._history=this._history.concat(s);let a={...r.candidates[0].content};a.role||(a.role="model"),this._history.push(w(a))}else{let a=I(r);a&&g.warn(`sendMessageStream() was unsuccessful. ${a}. Inspect response object for details.`)}}).catch(r=>{r.message!==$e&&r.name!=="AbortError"&&g.error(r)}),i}_getCallableFunctionCalls(t){let n=this.params?.tools?.find(o=>o.functionDeclarations);if(!n?.functionDeclarations)return;let s=Ye(t);if(s){for(let o of s)if(!n.functionDeclarations?.some(r=>r.name===o.name&&typeof r.functionReference=="function"))return;return s}}async _callFunctionsAsNeeded(t){let n=[],s=[],o=this.params?.tools?.find(i=>i.functionDeclarations);if(o&&o.functionDeclarations){for(let r of t){let a=o.functionDeclarations.find(c=>c.name===r.name);if(a?.functionReference){let c=Promise.resolve(a.functionReference(r.args)).catch(u=>{let p=new d(l.ERROR,`Error in user-defined function "${a.name}": ${u.message}`);throw p.stack=u.stack,p});n.push({name:r.name,id:r.id,results:c}),s.push(c)}}await Promise.all(s);let i=[];for(let{name:r,id:a,results:c}of n){let u={name:r,response:await c};a&&(u.id=a),i.push({type:"functionResponse",functionResponse:u})}return i}else throw new d(l.REQUEST_ERROR,'No function declarations were provided in "tools".')}};var Jt=["text","inlineData","functionCall","functionResponse","thought","thoughtSignature"],zt={user:["text","inlineData","functionResponse"],function:["functionResponse"],model:["text","functionCall","thought","thoughtSignature"],system:["text"]},Be={user:["model"],function:["model"],model:["user","function"],system:[]};function Xt(e){let t=null;for(let n of e){let{role:s,parts:o}=n;if(!t&&s!=="user")throw new d(l.INVALID_CONTENT,`First Content should be with role 'user', got ${s}`);if(!Ue.includes(s))throw new d(l.INVALID_CONTENT,`Each item should include role field. Got ${s} but valid roles are: ${JSON.stringify(Ue)}`);if(!Array.isArray(o))throw new d(l.INVALID_CONTENT,"Content should have 'parts' property with an array of Parts");if(o.length===0)throw new d(l.INVALID_CONTENT,"Each Content should have at least one part");let i={text:0,inlineData:0,functionCall:0,functionResponse:0,thought:0,thoughtSignature:0,fileData:0,executableCode:0,codeExecutionResult:0};for(let a of o){if(a.type)i[a.type]+=1;else for(let c of["text","inlineData","functionCall","functionResponse","fileData","executableCode","codeExecutionResult"])c in a&&(i[c]+=1);"thought"in a&&a.thought&&(i.thought+=1),"thoughtSignature"in a&&a.thoughtSignature&&(i.thoughtSignature+=1)}let r=zt[s];for(let a of Jt)if(!r.includes(a)&&i[a]>0)throw new d(l.INVALID_CONTENT,`Content with role '${s}' can't contain '${a}' part`);if(t&&!Be[s].includes(t.role))throw new d(l.INVALID_CONTENT,`Content with role '${s}' can't follow '${t.role}'. Valid previous roles: ${JSON.stringify(Be)}`);t=n}}var ue=class extends le{constructor(t,n,s,o,i){super(t,o,i),this.model=n,this.chromeAdapter=s,this.params=o,this.requestOptions=i,o?.history&&(Xt(o.history),this._history=w(o.history)),this.params?.systemInstruction!=null&&(this.params={...this.params,systemInstruction:he(this.params.systemInstruction)})}_formatRequest(t,n){return{safetySettings:this.params?.safetySettings,generationConfig:this.params?.generationConfig,tools:this.params?.tools,toolConfig:this.params?.toolConfig,systemInstruction:this.params?.systemInstruction,contents:[...this._history,...n,t]}}_callGenerateContent(t,n){return Qe(this._apiSettings,this.model,t,this.chromeAdapter,{...this.requestOptions,...n})}_callGenerateContentStream(t,n){return Xe(this._apiSettings,this.model,t,this.chromeAdapter,{...this.requestOptions,...n})}async sendMessage(t,n){return this._sendMessage(t,n)}async sendMessageStream(t,n){return this._sendMessageStream(t,n)}};async function Qt(e,t,n,s){n=Mt(n);let o="";if(e.backend.backendType===S.GOOGLE_AI){let r=xt(n,t);o=JSON.stringify(r)}else o=JSON.stringify(n);return(await pe({model:t,task:"countTokens",apiSettings:e,stream:!1,singleRequestOptions:s},o)).json()}async function Zt(e,t,n,s,o){if(s?.mode===_.ONLY_ON_DEVICE)throw new d(l.UNSUPPORTED,"countTokens() is not supported for on-device models.");return Qt(e,t,n,o)}var de=class extends ae{constructor(t,n,s,o){super(t,n.model),this.chromeAdapter=o,this.generationConfig=n.generationConfig||{},en(this.generationConfig),this.safetySettings=n.safetySettings||[],this.tools=n.tools,this.toolConfig=n.toolConfig,this.systemInstruction=he(n.systemInstruction),this.requestOptions=s||{}}async initializeDeviceModel(t){if(!this.chromeAdapter||this.chromeAdapter.mode===_.ONLY_IN_CLOUD)return;if(await this.chromeAdapter.downloadIfAvailable(t)===A.UNAVAILABLE){let s=new d(l.API_NOT_ENABLED,"Local LanguageModel API not available in this environment.");if(this.chromeAdapter.mode===_.ONLY_ON_DEVICE)throw s;g.debug(s.message)}await this.chromeAdapter.downloadPromise}async generateContent(t,n){let s=oe(t);return Qe(this._apiSettings,this.model,{generationConfig:this.generationConfig,safetySettings:this.safetySettings,tools:this.tools,toolConfig:this.toolConfig,systemInstruction:this.systemInstruction,...s},this.chromeAdapter,{...this.requestOptions,...n})}async generateContentStream(t,n){let s=oe(t),{stream:o,response:i}=await Xe(this._apiSettings,this.model,{generationConfig:this.generationConfig,safetySettings:this.safetySettings,tools:this.tools,toolConfig:this.toolConfig,systemInstruction:this.systemInstruction,...s},this.chromeAdapter,{...this.requestOptions,...n});return{stream:o,response:i}}startChat(t){return new ue(this._apiSettings,this.model,this.chromeAdapter,{tools:this.tools,toolConfig:this.toolConfig,systemInstruction:this.systemInstruction,generationConfig:this.generationConfig,safetySettings:this.safetySettings,...t},this.requestOptions)}async countTokens(t,n){let s=oe(t);return Zt(this._apiSettings,this.model,s,this.chromeAdapter,{...this.requestOptions,...n})}};function en(e){if(e.thinkingConfig?.thinkingBudget!=null&&e.thinkingConfig?.thinkingLevel)throw new d(l.UNSUPPORTED,"Cannot set both thinkingBudget and thinkingLevel in a config.");if(e.responseSchema!=null&&e.responseJsonSchema!=null)throw new d(l.UNSUPPORTED,"Cannot set both responseSchema and responseJsonSchema in a config.");if((e.responseSchema!=null||e.responseJsonSchema!=null)&&e.responseMimeType!=="application/json"&&e.responseMimeType!=="text/x.enum")throw new d(l.UNSUPPORTED,'responseMimeType must be set to "application/json" or "text/x.enum" if responseSchema or responseJsonSchema are set.')}var tn="audio-processor",Jn=`
  class AudioProcessor extends AudioWorkletProcessor {
    constructor(options) {
      super();
      this.targetSampleRate = options.processorOptions.targetSampleRate;
      // 'sampleRate' is a global variable available inside the AudioWorkletGlobalScope,
      // representing the native sample rate of the AudioContext.
      this.inputSampleRate = sampleRate;
    }

    /**
     * This method is called by the browser's audio engine for each block of audio data.
     * Input is a single input, with a single channel (input[0][0]).
     */
    process(inputs) {
      const input = inputs[0];
      if (input && input.length > 0 && input[0].length > 0) {
        const pcmData = input[0]; // Float32Array of raw audio samples.
        
        // Simple linear interpolation for resampling.
        const resampled = new Float32Array(Math.round(pcmData.length * this.targetSampleRate / this.inputSampleRate));
        const ratio = pcmData.length / resampled.length;
        for (let i = 0; i < resampled.length; i++) {
          resampled[i] = pcmData[Math.floor(i * ratio)];
        }

        // Convert Float32 (-1, 1) samples to Int16 (-32768, 32767)
        const resampledInt16 = new Int16Array(resampled.length);
        for (let i = 0; i < resampled.length; i++) {
          const sample = Math.max(-1, Math.min(1, resampled[i]));
          if (sample < 0) {
            resampledInt16[i] = sample * 32768;
          } else {
            resampledInt16[i] = sample * 32767;
          }
        }
        
        this.port.postMessage(resampledInt16);
      }
      // Return true to keep the processor alive and processing the next audio block.
      return true;
    }
  }

  // Register the processor with a name that can be used to instantiate it from the main thread.
  registerProcessor('${tn}', AudioProcessor);
`;function nn(e=$(),t){e=F(e);let n=b(e,k),s=t?.backend??new N,o=St(s),i=n.getImmediate({identifier:o}),r=i.options;if(r){let a=t?.useLimitedUseAppCheckTokens,c=!!r.useLimitedUseAppCheckTokens;if(a!=null&&!!a!==c)throw new d(l.ALREADY_INITIALIZED,`getAI() has already been called for app "${e.name}" and this backend with useLimitedUseAppCheckTokens: ${c}. This option cannot be changed after the AI instance has been initialized. Pass the desired options to the first getAI() call for this app and backend, or omit useLimitedUseAppCheckTokens to reuse the existing instance.`);return i}return i.options={useLimitedUseAppCheckTokens:t?.useLimitedUseAppCheckTokens??!1},i}var sn=["mode","onDeviceParams","inCloudParams"];function on(e,t,n){let s=t,o;if(s.mode){for(let a of Object.keys(t))sn.includes(a)||g.warn(`When a hybrid inference mode is specified (mode is currently set to ${s.mode}), "${a}" cannot be configured at the top level. Configuration for in-cloud and on-device must be done separately in inCloudParams and onDeviceParams. Configuration values set outside of inCloudParams and onDeviceParams will be ignored.`);o=s.inCloudParams||{model:At}}else o=t;if(!o.model)throw new d(l.NO_MODEL,"Must provide a model name. Example: getGenerativeModel({ model: 'my-model-name' })");let i=e.chromeAdapterFactory?.(s.mode,typeof window>"u"?void 0:window,s.onDeviceParams),r=new de(e,o,n,i);return r._apiSettings.inferenceMode=s.mode,r}function rn(){D(new L(k,Ct,"PUBLIC").setMultipleInstances(!0)),v(Me,ie),v(Me,ie,"esm2020")}rn();var _e=new Map,nt={activated:!1,tokenObservers:[]},an={initialized:!1,enabled:!1};function f(e){return _e.get(e)||{...nt}}function cn(e,t){return _e.set(e,t),_e.get(e)}function X(){return an}var Ce="https://content-firebaseappcheck.googleapis.com/v1",ln="exchangeRecaptchaV3Token",un="exchangeRecaptchaEnterpriseToken",dn="exchangeDebugToken",Ze={RETRIAL_MIN_WAIT:30*1e3,RETRIAL_MAX_WAIT:960*1e3},pn=1440*60*1e3;var Re=class{constructor(t,n,s,o,i){if(this.operation=t,this.retryPolicy=n,this.getWaitDuration=s,this.lowerBound=o,this.upperBound=i,this.pending=null,this.nextErrorWaitInterval=o,o>i)throw new Error("Proactive refresh lower bound greater than upper bound!")}start(){this.nextErrorWaitInterval=this.lowerBound,this.process(!0).catch(()=>{})}stop(){this.pending&&(this.pending.reject("cancelled"),this.pending=null)}isRunning(){return!!this.pending}async process(t){this.stop();try{this.pending=new y,this.pending.promise.catch(n=>{}),await hn(this.getNextRun(t)),this.pending.resolve(),await this.pending.promise,this.pending=new y,this.pending.promise.catch(n=>{}),await this.operation(),this.pending.resolve(),await this.pending.promise,this.process(!0).catch(()=>{})}catch(n){this.retryPolicy(n)?this.process(!1).catch(()=>{}):this.stop()}}getNextRun(t){if(t)return this.nextErrorWaitInterval=this.lowerBound,this.getWaitDuration();{let n=this.nextErrorWaitInterval;return this.nextErrorWaitInterval*=2,this.nextErrorWaitInterval>this.upperBound&&(this.nextErrorWaitInterval=this.upperBound),n}}};function hn(e){return new Promise(t=>{setTimeout(t,e)})}var fn={"already-initialized":"You have already called initializeAppCheck() for FirebaseApp {$appName} with different options. To avoid this error, call initializeAppCheck() with the same options as when it was originally called. This will return the already initialized instance.","use-before-activation":"App Check is being used before initializeAppCheck() is called for FirebaseApp {$appName}. Call initializeAppCheck() before instantiating other Firebase services.","fetch-network-error":"Fetch failed to connect to a network. Check Internet connection. Original error: {$originalErrorMessage}.","fetch-parse-error":"Fetch client could not parse response. Original error: {$originalErrorMessage}.","fetch-status-error":"Fetch server returned an HTTP error status. HTTP status: {$httpStatus}.","storage-open":"Error thrown when opening storage. Original error: {$originalErrorMessage}.","storage-get":"Error thrown when reading from storage. Original error: {$originalErrorMessage}.","storage-set":"Error thrown when writing to storage. Original error: {$originalErrorMessage}.","recaptcha-error":"ReCAPTCHA error.","initial-throttle":"{$httpStatus} error. Attempts allowed again after {$time}",throttled:"Requests throttled due to previous {$httpStatus} error. Attempts allowed again after {$time}"},m=new Le("appCheck","AppCheck",fn);function J(e=!1){return e?self.grecaptcha?.enterprise:self.grecaptcha}function ye(e){if(!f(e).activated)throw m.create("use-before-activation",{appName:e.name})}function Ie(e){let t=Math.round(e/1e3),n=Math.floor(t/(3600*24)),s=Math.floor((t-n*3600*24)/3600),o=Math.floor((t-n*3600*24-s*3600)/60),i=t-n*3600*24-s*3600-o*60,r="";return n&&(r+=K(n)+"d:"),s&&(r+=K(s)+"h:"),r+=K(o)+"m:"+K(i)+"s",r}function K(e){return e===0?"00":e>=10?e.toString():"0"+e}async function Q({url:e,body:t},n){let s={"Content-Type":"application/json"},o=n.getImmediate({optional:!0});if(o){let h=await o.getHeartbeatsHeader();h&&(s["X-Firebase-Client"]=h)}let i={method:"POST",body:JSON.stringify(t),headers:s},r;try{r=await fetch(e,i)}catch(h){throw m.create("fetch-network-error",{originalErrorMessage:h?.message})}if(r.status!==200)throw m.create("fetch-status-error",{httpStatus:r.status});let a;try{a=await r.json()}catch(h){throw m.create("fetch-parse-error",{originalErrorMessage:h?.message})}let c=a.ttl.match(/^([\d.]+)(s)$/);if(!c||!c[2]||isNaN(Number(c[1])))throw m.create("fetch-parse-error",{originalErrorMessage:`ttl field (timeToLive) is not in standard Protobuf Duration format: ${a.ttl}`});let u=Number(c[1])*1e3,p=Date.now();return{token:a.token,expireTimeMillis:p+u,issuedAtTimeMillis:p}}function gn(e,t){let{projectId:n,appId:s,apiKey:o}=e.options;return{url:`${Ce}/projects/${n}/apps/${s}:${ln}?key=${o}`,body:{recaptcha_v3_token:t}}}function mn(e,t){let{projectId:n,appId:s,apiKey:o}=e.options;return{url:`${Ce}/projects/${n}/apps/${s}:${un}?key=${o}`,body:{recaptcha_enterprise_token:t}}}function st(e,t){let{projectId:n,appId:s,apiKey:o}=e.options;return{url:`${Ce}/projects/${n}/apps/${s}:${dn}?key=${o}`,body:{debug_token:t}}}var En="firebase-app-check-database",Tn=1,x="firebase-app-check-store",ot="debug-token",q=null;function it(){return q||(q=new Promise((e,t)=>{try{let n=indexedDB.open(En,Tn);n.onsuccess=s=>{e(s.target.result)},n.onerror=s=>{t(m.create("storage-open",{originalErrorMessage:s.target.error?.message}))},n.onupgradeneeded=s=>{let o=s.target.result;s.oldVersion===0&&o.createObjectStore(x,{keyPath:"compositeKey"})}}catch(n){t(m.create("storage-open",{originalErrorMessage:n?.message}))}}),q)}function _n(e){return at(ct(e))}function Rn(e,t){return rt(ct(e),t)}function An(e){return rt(ot,e)}function Sn(){return at(ot)}async function rt(e,t){let s=(await it()).transaction(x,"readwrite"),i=s.objectStore(x).put({compositeKey:e,value:t});return new Promise((r,a)=>{i.onsuccess=c=>{r()},s.onerror=c=>{a(m.create("storage-set",{originalErrorMessage:c.target.error?.message}))}})}async function at(e){let n=(await it()).transaction(x,"readonly"),o=n.objectStore(x).get(e);return new Promise((i,r)=>{o.onsuccess=a=>{let c=a.target.result;i(c?c.value:void 0)},n.onerror=a=>{r(m.create("storage-get",{originalErrorMessage:a.target.error?.message}))}})}function ct(e){return`${e.options.appId}-${e.name}`}var C=new G("@firebase/app-check");async function wn(e){if(Z()){let t;try{t=await _n(e)}catch(n){C.warn(`Failed to read token from IndexedDB. Error: ${n}`)}return t}}function Ee(e,t){return Z()?Rn(e,t).catch(n=>{C.warn(`Failed to write token to IndexedDB. Error: ${n}`)}):Promise.resolve()}async function On(e){let t;try{t=await Sn()}catch{}if(t)return t;{let n=crypto.randomUUID(),s=`To use this token for app debugging, register it with your project.

Firebase App Check debug token: ${n}

`,o=e?.options.appId,i=e?.options.projectId;return i&&o?s+=`You can do so in the Firebase Console:
https://console.firebase.google.com/project/${i}/appcheck/apps?selectedAppId=${o}

Or using the Firebase CLI:
firebase appcheck:debugtokens:create ${n} --project ${i} --app ${o}

`:s+=`You will need to add it to your app's App Check settings in the Firebase Console for it to work.

`,s+=`Note: To keep your project secure, please revoke and delete this token using the
Firebase Console or the CLI (\`firebase appcheck:debugtokens:delete\`) when you finish debugging.

Warning: This debug token is a secret and should not be shared or uploaded to source code.

Debug Token Guide: https://firebase.google.com/docs/app-check/web/debug-provider
Firebase CLI install instructions: https://firebase.google.com/docs/cli
`,console.log(s),An(n).catch(r=>C.warn(`Failed to persist debug token to IndexedDB. Error: ${r}`)),n}}function be(){return X().enabled}async function ke(){let e=X();if(e.enabled&&e.token)return e.token.promise;throw Error(`
            Can't get debug token in production mode.
        `)}function Cn(e){let t=U(),n=X();if(n.initialized=!0,typeof t.FIREBASE_APPCHECK_DEBUG_TOKEN!="string"&&t.FIREBASE_APPCHECK_DEBUG_TOKEN!==!0)return;n.enabled=!0;let s=new y;n.token=s,typeof t.FIREBASE_APPCHECK_DEBUG_TOKEN=="string"?s.resolve(t.FIREBASE_APPCHECK_DEBUG_TOKEN):s.resolve(On(e))}var yn={error:"UNKNOWN_ERROR"};function In(e){return Ne.encodeString(JSON.stringify(e),!1)}async function Ae(e,t=!1,n=!1){let s=e.app;ye(s);let o=f(s),i=o.token,r;if(i&&!P(i)&&(o.token=void 0,i=void 0),!i){let u=await o.cachedTokenPromise;u&&(P(u)?i=u:await Ee(s,void 0))}if(!t&&i&&P(i))return{token:i.token};let a=!1;if(be())try{let u=await ke();o.exchangeTokenPromise||(o.exchangeTokenPromise=Q(st(s,u),e.heartbeatServiceProvider).finally(()=>{o.exchangeTokenPromise=void 0}),a=!0);let p=await o.exchangeTokenPromise;return await Ee(s,p),o.token=p,{token:p.token}}catch(u){return u.code==="appCheck/throttled"||u.code==="appCheck/initial-throttle"?C.warn(u.message):n&&C.error(u),Te(u)}try{o.exchangeTokenPromise||(o.exchangeTokenPromise=o.provider.getToken().finally(()=>{o.exchangeTokenPromise=void 0}),a=!0),i=await f(s).exchangeTokenPromise}catch(u){u.code==="appCheck/throttled"||u.code==="appCheck/initial-throttle"?C.warn(u.message):n&&C.error(u),r=u}let c;return i?r?P(i)?c={token:i.token,internalError:r}:c=Te(r):(c={token:i.token},o.token=i,await Ee(s,i)):c=Te(r),a&&dt(s,c),c}async function bn(e){let t=e.app;ye(t);let{provider:n}=f(t);if(be()){let s=await ke(),o=st(t,s);o.body.limited_use=!0;let{token:i}=await Q(o,e.heartbeatServiceProvider);return{token:i}}else{let{token:s}=await n.getToken(!0);return{token:s}}}function lt(e,t,n,s){let{app:o}=e,i=f(o),r={next:n,error:s,type:t};if(i.tokenObservers=[...i.tokenObservers,r],i.token&&P(i.token)){let a=i.token;Promise.resolve().then(()=>{n({token:a.token}),et(e)}).catch(()=>{})}i.cachedTokenPromise.then(()=>et(e))}function ut(e,t){let n=f(e),s=n.tokenObservers.filter(o=>o.next!==t);s.length===0&&n.tokenRefresher&&n.tokenRefresher.isRunning()&&n.tokenRefresher.stop(),n.tokenObservers=s}function et(e){let{app:t}=e,n=f(t),s=n.tokenRefresher;s||(s=kn(e),n.tokenRefresher=s),!s.isRunning()&&n.isTokenAutoRefreshEnabled&&s.start()}function kn(e){let{app:t}=e;return new Re(async()=>{let n=f(t),s;if(n.token?s=await Ae(e,!0):s=await Ae(e),s.error)throw s.error;if(s.internalError)throw s.internalError},()=>!0,()=>{let n=f(t);if(n.token){let s=n.token.issuedAtTimeMillis+(n.token.expireTimeMillis-n.token.issuedAtTimeMillis)*.5+3e5,o=n.token.expireTimeMillis-300*1e3;return s=Math.min(s,o),Math.max(0,s-Date.now())}else return 0},Ze.RETRIAL_MIN_WAIT,Ze.RETRIAL_MAX_WAIT)}function dt(e,t){let n=f(e).tokenObservers;for(let s of n)try{s.type==="EXTERNAL"&&t.error!=null?s.error(t.error):s.next(t)}catch{}}function P(e){return e.expireTimeMillis-Date.now()>0}function Te(e){return{token:In(yn),error:e}}var Se=class{constructor(t,n){this.app=t,this.heartbeatServiceProvider=n}_delete(){let{tokenObservers:t}=f(this.app);for(let n of t)ut(this.app,n.next);return Promise.resolve()}};function Nn(e,t){return new Se(e,t)}function Pn(e){return{getToken:t=>Ae(e,t),getLimitedUseToken:()=>bn(e),addTokenListener:t=>lt(e,"INTERNAL",t),removeTokenListener:t=>ut(e.app,t)}}var Ln="@firebase/app-check",Dn="0.13.2";var vn="https://www.google.com/recaptcha/api.js",Mn="https://www.google.com/recaptcha/enterprise.js";function xn(e,t){let n=new y,s=f(e);s.reCAPTCHAState={initialized:n};let o=pt(e),i=J(!1);return i?z(e,t,i,o,n):Gn(()=>{let r=J(!1);if(!r)throw new Error("no recaptcha");z(e,t,r,o,n)}),n.promise}function Un(e,t){let n=new y,s=f(e);s.reCAPTCHAState={initialized:n};let o=pt(e),i=J(!0);return i?z(e,t,i,o,n):$n(()=>{let r=J(!0);if(!r)throw new Error("no recaptcha");z(e,t,r,o,n)}),n.promise}function z(e,t,n,s,o){n.ready(()=>{Fn(e,t,n,s),o.resolve(n)})}function pt(e){let t=`fire_app_check_${e.name}`,n=document.createElement("div");return n.id=t,n.style.display="none",document.body.appendChild(n),t}async function ht(e){ye(e);let n=await f(e).reCAPTCHAState.initialized.promise;return new Promise((s,o)=>{let i=f(e).reCAPTCHAState;n.ready(()=>{s(n.execute(i.widgetId,{action:"fire_app_check"}))})})}function Fn(e,t,n,s){let o=n.render(s,{sitekey:t,size:"invisible",callback:()=>{f(e).reCAPTCHAState.succeeded=!0},"error-callback":()=>{f(e).reCAPTCHAState.succeeded=!1}}),i=f(e);i.reCAPTCHAState={...i.reCAPTCHAState,widgetId:o}}function Gn(e){let t=document.createElement("script");ee(t,vn),t.onload=e,document.head.appendChild(t)}function $n(e){let t=document.createElement("script");ee(t,Mn+"?render=explicit"),t.onload=e,document.head.appendChild(t)}var we=class e{constructor(t){this._siteKey=t,this._throttleData=null}async getToken(t=!1){gt(this._throttleData);let n=await ht(this._app).catch(o=>{throw m.create("recaptcha-error")});if(!f(this._app).reCAPTCHAState?.succeeded)throw m.create("recaptcha-error");let s;try{let o=gn(this._app,n);t&&(o.body.limited_use=!0),s=await Q(o,this._heartbeatServiceProvider)}catch(o){throw o.code?.includes("fetch-status-error")?(this._throttleData=ft(Number(o.customData?.httpStatus),this._throttleData),m.create("initial-throttle",{time:Ie(this._throttleData.allowRequestsAfter-Date.now()),httpStatus:this._throttleData.httpStatus})):o}return this._throttleData=null,s}initialize(t){this._app=t,this._heartbeatServiceProvider=b(t,"heartbeat"),xn(t,this._siteKey).catch(()=>{})}isEqual(t){return t instanceof e?this._siteKey===t._siteKey:!1}},Oe=class e{constructor(t){this._siteKey=t,this._throttleData=null}async getToken(t=!1){gt(this._throttleData);let n=await ht(this._app).catch(o=>{throw m.create("recaptcha-error")});if(!f(this._app).reCAPTCHAState?.succeeded)throw m.create("recaptcha-error");let s;try{let o=mn(this._app,n);t&&(o.body.limited_use=!0),s=await Q(o,this._heartbeatServiceProvider)}catch(o){throw o.code?.includes("fetch-status-error")?(this._throttleData=ft(Number(o.customData?.httpStatus),this._throttleData),m.create("initial-throttle",{time:Ie(this._throttleData.allowRequestsAfter-Date.now()),httpStatus:this._throttleData.httpStatus})):o}return this._throttleData=null,s}initialize(t){this._app=t,this._heartbeatServiceProvider=b(t,"heartbeat"),Un(t,this._siteKey).catch(()=>{})}isEqual(t){return t instanceof e?this._siteKey===t._siteKey:!1}};function ft(e,t){if(e===404||e===403)return{backoffCount:1,allowRequestsAfter:Date.now()+pn,httpStatus:e};{let n=t?t.backoffCount:0,s=De(n,1e3,2);return{backoffCount:n+1,allowRequestsAfter:Date.now()+s,httpStatus:e}}}function gt(e){if(e&&Date.now()-e.allowRequestsAfter<=0)throw m.create("throttled",{time:Ie(e.allowRequestsAfter-Date.now()),httpStatus:e.httpStatus})}function Hn(e=$(),t){e=F(e);let n=b(e,"app-check");if(X().initialized||Cn(e),be()&&ke().then(o=>{console.log(`Firebase App Check debug token: ${o}`)}),n.isInitialized()){let o=n.getImmediate(),i=n.getOptions();if(i&&!!i.isTokenAutoRefreshEnabled==!!t.isTokenAutoRefreshEnabled&&i.provider?.isEqual(t.provider))return o;throw m.create("already-initialized",{appName:e.name})}let s=n.initialize({options:t});return Bn(e,t.provider,t.isTokenAutoRefreshEnabled),f(e).isTokenAutoRefreshEnabled&&lt(s,"INTERNAL",()=>{}),s}function Bn(e,t,n=!1){let s=cn(e,{...nt});s.activated=!0,s.provider=t,s.cachedTokenPromise=wn(e).then(o=>(o&&P(o)&&(s.token=o,dt(e,{token:o.token})),o)),s.isTokenAutoRefreshEnabled=n&&e.automaticDataCollectionEnabled,!e.automaticDataCollectionEnabled&&n&&C.warn("`isTokenAutoRefreshEnabled` is true but `automaticDataCollectionEnabled` was set to false during `initializeApp()`. This blocks automatic token refresh."),s.provider.initialize(e)}var Vn="app-check",tt="app-check-internal";function Wn(){D(new L(Vn,e=>{let t=e.getProvider("app").getImmediate(),n=e.getProvider("heartbeat");return Nn(t,n)},"PUBLIC").setInstantiationMode("EXPLICIT").setInstanceCreatedCallback((e,t,n)=>{e.getProvider(tt).initialize()})),D(new L(tt,e=>{let t=e.getProvider("app-check").getImmediate();return Pn(t)},"PUBLIC").setInstantiationMode("EXPLICIT")),v(Ln,Dn)}Wn();export{N as GoogleAIBackend,Oe as ReCaptchaEnterpriseProvider,we as ReCaptchaV3Provider,nn as getAI,on as getGenerativeModel,Hn as initializeAppCheck};
/*! Bundled license information:

@firebase/ai/dist/esm/index.esm.js:
@firebase/ai/dist/esm/index.esm.js:
@firebase/ai/dist/esm/index.esm.js:
@firebase/ai/dist/esm/index.esm.js:
@firebase/ai/dist/esm/index.esm.js:
@firebase/ai/dist/esm/index.esm.js:
  (**
   * @license
   * Copyright 2024 Google LLC
   *
   * Licensed under the Apache License, Version 2.0 (the "License");
   * you may not use this file except in compliance with the License.
   * You may obtain a copy of the License at
   *
   *   http://www.apache.org/licenses/LICENSE-2.0
   *
   * Unless required by applicable law or agreed to in writing, software
   * distributed under the License is distributed on an "AS IS" BASIS,
   * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
   * See the License for the specific language governing permissions and
   * limitations under the License.
   *)

@firebase/ai/dist/esm/index.esm.js:
  (**
   * @license
   * Copyright 2024 Google LLC
   *
   * Licensed under the Apache License, Version 2.0 (the "License");
   * you may not use this file except in compliance with the License.
   * You may obtain a copy of the License at
   *
   *   http://www.apache.org/licenses/LICENSE-2.0
   *
   * Unless required by applicable law or agreed to in writing, software
   * distributed under the License is distributed on an "AS IS" BASIS,
   * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
   * See the License for the specific language governing permissions and
   * limitations under the License.
   *)
  (**
   * @license
   * Copyright 2025 Google LLC
   *
   * Licensed under the Apache License, Version 2.0 (the "License");
   * you may not use this file except in compliance with the License.
   * You may obtain a copy of the License at
   *
   *   http://www.apache.org/licenses/LICENSE-2.0
   *
   * Unless required by applicable law or agreed to in writing, software
   * distributed under the License is distributed on an "AS IS" BASIS,
   * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
   * See the License for the specific language governing permissions and
   * limitations under the License.
   *)

@firebase/ai/dist/esm/index.esm.js:
  (**
   * @license
   * Copyright 2025 Google LLC
   *
   * Licensed under the Apache License, Version 2.0 (the "License");
   * you may not use this file except in compliance with the License.
   * You may obtain a copy of the License at
   *
   *   http://www.apache.org/licenses/LICENSE-2.0
   *
   * Unless required by applicable law or agreed to in writing, software
   * distributed under the License is distributed on an "AS IS" BASIS,
   * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
   * See the License for the specific language governing permissions and
   * limitations under the License.
   *)
  (**
   * @license
   * Copyright 2024 Google LLC
   *
   * Licensed under the Apache License, Version 2.0 (the "License");
   * you may not use this file except in compliance with the License.
   * You may obtain a copy of the License at
   *
   *   http://www.apache.org/licenses/LICENSE-2.0
   *
   * Unless required by applicable law or agreed to in writing, software
   * distributed under the License is distributed on an "AS IS" BASIS,
   * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
   * See the License for the specific language governing permissions and
   * limitations under the License.
   *)

@firebase/ai/dist/esm/index.esm.js:
  (**
   * @license
   * Copyright 2026 Google LLC
   *
   * Licensed under the Apache License, Version 2.0 (the "License");
   * you may not use this file except in compliance with the License.
   * You may obtain a copy of the License at
   *
   *   http://www.apache.org/licenses/LICENSE-2.0
   *
   * Unless required by applicable law or agreed to in writing, software
   * distributed under the License is distributed on an "AS IS" BASIS,
   * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
   * See the License for the specific language governing permissions and
   * limitations under the License.
   *)
  (**
   * @license
   * Copyright 2024 Google LLC
   *
   * Licensed under the Apache License, Version 2.0 (the "License");
   * you may not use this file except in compliance with the License.
   * You may obtain a copy of the License at
   *
   *   http://www.apache.org/licenses/LICENSE-2.0
   *
   * Unless required by applicable law or agreed to in writing, software
   * distributed under the License is distributed on an "AS IS" BASIS,
   * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
   * See the License for the specific language governing permissions and
   * limitations under the License.
   *)
  (**
   * @license
   * Copyright 2025 Google LLC
   *
   * Licensed under the Apache License, Version 2.0 (the "License");
   * you may not use this file except in compliance with the License.
   * You may obtain a copy of the License at
   *
   *   http://www.apache.org/licenses/LICENSE-2.0
   *
   * Unless required by applicable law or agreed to in writing, software
   * distributed under the License is distributed on an "AS IS" BASIS,
   * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
   * See the License for the specific language governing permissions and
   * limitations under the License.
   *)

@firebase/ai/dist/esm/index.esm.js:
@firebase/ai/dist/esm/index.esm.js:
@firebase/ai/dist/esm/index.esm.js:
@firebase/ai/dist/esm/index.esm.js:
@firebase/ai/dist/esm/index.esm.js:
  (**
   * @license
   * Copyright 2025 Google LLC
   *
   * Licensed under the Apache License, Version 2.0 (the "License");
   * you may not use this file except in compliance with the License.
   * You may obtain a copy of the License at
   *
   *   http://www.apache.org/licenses/LICENSE-2.0
   *
   * Unless required by applicable law or agreed to in writing, software
   * distributed under the License is distributed on an "AS IS" BASIS,
   * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
   * See the License for the specific language governing permissions and
   * limitations under the License.
   *)

@firebase/ai/dist/esm/index.esm.js:
  (**
   * @license
   * Copyright 2026 Google LLC
   *
   * Licensed under the Apache License, Version 2.0 (the "License");
   * you may not use this file except in compliance with the License.
   * You may obtain a copy of the License at
   *
   *   http://www.apache.org/licenses/LICENSE-2.0
   *
   * Unless required by applicable law or agreed to in writing, software
   * distributed under the License is distributed on an "AS IS" BASIS,
   * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
   * See the License for the specific language governing permissions and
   * limitations under the License.
   *)

@firebase/app-check/dist/esm/index.esm.js:
  (**
   * @license
   * Copyright 2020 Google LLC
   *
   * Licensed under the Apache License, Version 2.0 (the "License");
   * you may not use this file except in compliance with the License.
   * You may obtain a copy of the License at
   *
   *   http://www.apache.org/licenses/LICENSE-2.0
   *
   * Unless required by applicable law or agreed to in writing, software
   * distributed under the License is distributed on an "AS IS" BASIS,
   * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
   * See the License for the specific language governing permissions and
   * limitations under the License.
   *)
  (**
   * @license
   * Copyright 2021 Google LLC
   *
   * Licensed under the Apache License, Version 2.0 (the "License");
   * you may not use this file except in compliance with the License.
   * You may obtain a copy of the License at
   *
   *   http://www.apache.org/licenses/LICENSE-2.0
   *
   * Unless required by applicable law or agreed to in writing, software
   * distributed under the License is distributed on an "AS IS" BASIS,
   * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
   * See the License for the specific language governing permissions and
   * limitations under the License.
   *)

@firebase/app-check/dist/esm/index.esm.js:
  (**
   * @license
   * Copyright 2020 Google LLC
   *
   * Licensed under the Apache License, Version 2.0 (the "License");
   * you may not use this file except in compliance with the License.
   * You may obtain a copy of the License at
   *
   *   http://www.apache.org/licenses/LICENSE-2.0
   *
   * Unless required by applicable law or agreed to in writing, software
   * distributed under the License is distributed on an "AS IS" BASIS,
   * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
   * See the License for the specific language governing permissions and
   * limitations under the License.
   *)

@firebase/app-check/dist/esm/index.esm.js:
  (**
   * @license
   * Copyright 2021 Google LLC
   *
   * Licensed under the Apache License, Version 2.0 (the "License");
   * you may not use this file except in compliance with the License.
   * You may obtain a copy of the License at
   *
   *   http://www.apache.org/licenses/LICENSE-2.0
   *
   * Unless required by applicable law or agreed to in writing, software
   * distributed under the License is distributed on an "AS IS" BASIS,
   * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
   * See the License for the specific language governing permissions and
   * limitations under the License.
   *)
*/
