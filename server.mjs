/* CLI entry point retained for browser and VS Code workflows. */
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import serverModule from './server.cjs';
const {createStudylineServer}=serverModule;
export {createStudylineServer};
if(process.argv[1]&&pathToFileURL(path.resolve(process.argv[1])).href===import.meta.url){
  const host='127.0.0.1',port=Number(process.env.STUDYLINE_PORT||4173),server=createStudylineServer({host,port});
  server.listen(port,host,()=>console.log(`Studyline available at http://${host}:${port}${serverModule.isAIConfigured(process.env)?' · AI proxy configured':' · AI not configured'}`));
}
