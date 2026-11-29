import {chromium} from '../../drilling-tests/node_modules/playwright/index.mjs';
import {readFile,writeFile} from 'node:fs/promises';
import assert from 'node:assert/strict';
const plan=JSON.parse(await readFile('release-evidence/release-plan.json','utf8')),preview=plan.previewUrl;
const browser=await chromium.launch({executablePath:process.env.ROBOTYX_CHROMIUM_PATH||'/usr/bin/google-chrome',headless:true,args:['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
const results=[];
try{for(const width of [390,1920]){
 const context=await browser.newContext({viewport:{width,height:width===390?844:1080},isMobile:width===390,hasTouch:width===390,ignoreHTTPSErrors:true});
 await context.route('**/*',route=>{const r=route.request(),url=new URL(r.url());if(r.method()!=='GET'||/\/.netlify\/functions\/|\/rest\/v1\//.test(url.pathname))return route.abort();return route.continue();});
 const attemptedFeedRequests = [];
 context.on('request', request => {
   if (request.method() === 'POST' && (/witsml|WMLS|\/soap(?:$|[?#])/i.test(request.url()) ||
       'soapaction' in request.headers() || 'x-witsml-authorization' in request.headers())) {
     attemptedFeedRequests.push(true);
   }
 });
 await context.addInitScript(() => {
   sessionStorage.setItem('dw-witsml-cred', JSON.stringify({user:'fixture',pass:'offline-fixture'}));
   localStorage.setItem('dw-witsml-remember', JSON.stringify({auto:true, user:'fixture'}));
 });
 const page=await context.newPage();page.setDefaultTimeout(120000);const errors=[];page.on('pageerror',e=>errors.push(e.message));
 await page.goto(preview+'/ops',{waitUntil:'domcontentloaded'});await page.locator('.on-top #onPumps').waitFor();await page.waitForFunction(()=>[...document.styleSheets].some(s=>s.href?.includes('opsnow_pumps.css')));
 assert.equal(await page.locator('#onState').innerText(), 'WITSML disconnected');
 assert.equal(await page.locator('#onGo').isVisible(), false);
 const opsDisconnected = await page.evaluate(async () => {
   const wire = await import('./opsnow_wire.js');
   try { await wire.get('well', '', ''); } catch (err) {
     return err.closed && !wire.hasCred() && wire.state.calls === 0 && !sessionStorage.getItem('dw-witsml-cred');
   }
   return false;
 });
 assert.ok(opsDisconnected);
 assert.equal(await page.locator('.on-pump-picture').count(),0);assert.equal(await page.locator('[data-drive-value]').innerText(),'—');assert.equal(await page.locator('#onPumps').getAttribute('data-state'),'unknown');
 assert.ok((await page.locator('#onPumps').boundingBox()).height<=80);assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true);
 await page.locator('[data-bha-context]').click();const frame=page.frameLocator('#bha-context-panel iframe');await frame.locator('[data-action="example"]').click();assert.equal(await frame.locator('tbody tr').count(),12);await frame.locator('[data-action="exit"]').click();await page.waitForFunction(()=>document.querySelector('#bha-context-panel').hidden);
 await page.screenshot({path:'release-evidence/ops-'+width+'.png'});results.push({width,check:'Real preview Ops loads compact pump/top-drive status; BHA opens and returns; no source substitution'});
 await page.locator('#onPerformance').click();const performance=page.locator('#ops-performance');await performance.waitFor();assert.equal(await performance.locator('[data-settings]').getAttribute('open'),null);assert.match(await performance.locator('[data-method]').innerText(),/Waiting for two actual surveys/);assert.equal(await performance.locator('tbody tr').count(),0);assert.match(await performance.locator('[data-source]').innerText(),/Waiting for surveys/);assert.doesNotMatch(await performance.locator('[data-source]').innerText(),/Historical record|Recorded workbook surveys/);assert.equal(await performance.evaluate(e=>e.scrollWidth<=e.clientWidth+1),true);await page.screenshot({path:'release-evidence/performance-'+width+'.png'});await page.keyboard.press('Escape');assert.equal(await performance.evaluate(e=>e.open),false);results.push({width,check:'Actual preview Performance entry loads without simulated substitutes, waits for scoped surveys, hides settings and preserves Escape'});
 await page.locator('#onGear').focus();await page.keyboard.press('q');const landing=page.locator('#landing-dialog');await landing.waitFor();assert.equal(await landing.locator('a[href="./directional-drilling/index.html"]').count(),1);await landing.locator('[name=source]').selectOption('manual');
 for(const [name,value]of Object.entries({draftName:'SIM preview acceptance',tieMd:100,tieInc:10,tieAzi:350,tieN:0,tieE:0,tieTvd:100,md:1000,inc:90,azi:10,maxDls:6}))await landing.locator('[name='+name+']').fill(String(value));
 await landing.getByRole('button',{name:'Search landing solutions',exact:true}).click();await page.waitForFunction(()=>document.querySelectorAll('#landing-dialog [data-results] tbody tr').length===1);assert.match(await landing.locator('[data-audit-summary]').innerText(),/1 evaluated/);await landing.locator('[data-audit] [data-replay-next]').click();await page.waitForFunction(()=>document.querySelector('#landing-dialog [data-audit-current]')?.textContent.startsWith('Case 1 /'));assert.equal(await landing.locator('svg').count(),2);assert.match(await landing.locator('[data-status]').innerText(),/1 evaluated.*exact-tangent-bound-attained/);assert.equal(await landing.locator('[data-hard]').isVisible(),false);assert.equal(await landing.locator('[data-joints] tbody tr').count(),150);assert.match(await landing.locator('[data-joint-current]').innerText(),/dogleg.*DLS/);await page.screenshot({path:'release-evidence/landing-planner-'+width+'.png'});
 await page.emulateMedia({reducedMotion:'reduce'});await landing.locator('[data-howto]').click();const howto=page.locator('#landing-demo');await page.waitForFunction(()=>document.querySelector('#landing-demo')?.dataset.done==='true');assert.match(await howto.locator('[data-message]').innerText(),/SIM solution found/);assert.equal(await howto.locator('[data-target-space] [data-window-id]').count(),3);assert.equal(await howto.locator('[data-bit-md]').getAttribute('data-bit-md'),'0');await howto.locator('[data-play]').click();await page.waitForFunction(()=>document.querySelector('#landing-demo')?.dataset.wellDone==='true',null,{timeout:180000});assert.match(await howto.locator('[data-message]').innerText(),/MD 500.000.*TVD 300.000/);assert.equal(await howto.locator('[data-window-status] tr[data-status=passed]').count(),3);assert.equal(await howto.locator('[data-target-space] [data-window-status=passed]').count(),3);await howto.locator('[data-space]').scrollIntoViewIfNeeded();await page.screenshot({path:'release-evidence/landing-target-windows-'+width+'.png'});await howto.locator('[data-late]').click();await page.waitForFunction(()=>document.querySelector('#landing-demo')?.dataset.done==='true');assert.equal(await howto.locator('[data-message]').getAttribute('data-hard'),'true');assert.equal(await howto.locator('[data-geology] strong').innerText(),'TARGET TVD IS NOW LOWER');await page.screenshot({path:'release-evidence/landing-howto-hard-'+width+'.png'});await page.keyboard.press('Escape');assert.equal(await landing.evaluate(e=>e.open),true);
 await page.emulateMedia({reducedMotion:'no-preference'});await landing.locator('[name=maxDls]').fill('.1');await landing.getByRole('button',{name:'Search landing solutions',exact:true}).click();await page.waitForFunction(()=>document.querySelector('#landing-dialog [data-status]')?.textContent.includes('No candidate is recommended'));assert.equal(await landing.locator('[data-hard]').isVisible(),true);assert.equal(await landing.locator('[data-hard]').evaluate(e=>getComputedStyle(e).animationName),'landing-hard-pulse');assert.equal(await landing.evaluate(e=>e.scrollWidth<=e.clientWidth+1),true);await page.keyboard.press('Escape');assert.equal(await landing.evaluate(e=>e.open),false);results.push({width,check:'Actual preview Q planner stops at the proven tangent bound and exposes the evaluated-case ledger; isolated how-to shows normal/hard cases; live-form hard warning pulses red; Escape returns without changing source data'});
 await page.locator('#onLandingWorkspace').click();const workspace=page.locator('#ops-landing');await workspace.waitFor();assert.equal(await workspace.locator('form').count(),0);assert.equal(await workspace.locator('iframe').count(),0);assert.equal(await workspace.getAttribute('data-state'),'hard');await workspace.locator('[data-settings]').click();await landing.locator('[name=maxDls]').fill('6');await landing.getByRole('button',{name:'Search landing solutions',exact:true}).click();await page.waitForFunction(()=>document.querySelectorAll('#landing-dialog [data-results] tbody tr').length===1&&!document.querySelector('#landing-dialog [type=submit]').disabled);await page.keyboard.press('Escape');await workspace.waitFor();assert.equal(await workspace.getAttribute('data-state'),'draft');assert.match(await workspace.locator('[data-next]').innerText(),/DLS/);assert.equal(await workspace.locator('[data-space] svg').count(),1);await page.screenshot({path:'release-evidence/ops-landing-guidance-'+width+'.png'});await workspace.locator('[data-tab=simulation]').click();await page.frameLocator('#ops-landing iframe').locator('body[data-ready=true]').waitFor();assert.match(await workspace.locator('[data-simulation]').innerText(),/SIMULATED/);await page.screenshot({path:'release-evidence/ops-landing-simulation-'+width+'.png'});await workspace.locator('[data-tab=guidance]').click();assert.equal(await workspace.locator('iframe').count(),0);assert.equal(await workspace.getAttribute('data-state'),'draft');assert.equal(await workspace.evaluate(e=>e.scrollWidth<=e.clientWidth+1),true);await workspace.locator('[data-schedule] summary').click();assert.equal(await workspace.evaluate(e=>e.scrollWidth<=e.clientWidth+1),true);await page.keyboard.press('Escape');results.push({width,check:'Main Ops landing workspace hides forms in Settings, displays exact planned joints and 3D path, embeds independent simulation lazily, disposes it on return, and keeps manual previews labelled as drafts'});
 await page.locator('#onGear').click();await page.locator('#onWellTarget').fill('SIM NEXT ACCEPTANCE');await page.locator('#onOpenWell').click();await page.waitForURL(url=>url.searchParams.get('well')==='SIM NEXT ACCEPTANCE');await page.locator('#onLandingWorkspace').waitFor();assert.equal(await page.locator('#onWell').innerText(),'SIM NEXT ACCEPTANCE');assert.equal(await page.locator('#onLandingDock').getAttribute('data-state'),'setup');results.push({width,check:'Actual Ops Open well control changes the well URL and reloads into a clean unconfigured scope without reusing prior survey data or target'});
 await page.goto(preview+'/joints.html#tally',{waitUntil:'domcontentloaded'});await page.locator('#onPipeChecks').waitFor({state:'attached'});await page.locator('#tbHead').waitFor({state:'attached'});assert.match(await page.locator('#onPipeChecks').textContent(),/tally in-hole count is unconfirmed/);assert.equal(await page.evaluate(()=>document.documentElement.dataset.page),'joints');results.push({width,check:'Actual Joints and Tally load depth reconciliation with missing bit depth kept unconfirmed'});
 const refResponse=await page.request.get(preview+'/data/dr101l-wb04-measured-tally.json');assert.equal(refResponse.ok(),true);const ref=await refResponse.json();assert.equal(ref.joints.length,189);assert.equal(ref.bhaLen,48.53);assert.equal(ref.startMd,822.53);assert.equal(ref.wellbore,'WB04B01');
 const operational=await page.evaluate(async()=>{const m=await import('./opsnow_operation_report.mjs?v=eow1118'),r=m.reportedOperation('DR101L','WB04B01');return {r,wrongScope:m.reportedOperation('DR101L','WB03'),referenceMd:m.drillingReferenceMd(r,900,2618.9),conflict:m.reportDepthIssue(r,2700)};});assert.equal(operational.r.tdMd,2618.9);assert.equal(operational.r.linerDepth,null);assert.equal(operational.r.tdAt,null);assert.equal(operational.referenceMd,2618.9);assert.equal(operational.wrongScope,null);assert.match(operational.conflict,/exceeds reported TD/);results.push({width,check:'Actual preview serves the dated, scoped end-of-well report; no fabricated TD time or liner depth; off-bottom position cannot renumber TD reference'});
 const empty=await page.evaluate(async reference=>{const m=await import('./opsnow_tally_compare.mjs?v=bha1118');return m.compareDerivedTally([],reference);},ref);assert.equal(empty.rows.length,0);assert.equal(empty.inventory.length,189);assert.ok(Math.abs(empty.carriedReference-774)<1e-8);results.push({width,check:'Published reference contains all 189 inventory entries; BHA baseline counted once; no BHE match manufactured without readings'});
 await page.goto(preview+'/?nosplash=1',{waitUntil:'domcontentloaded'});assert.equal(await page.locator('#wellFolderEntry').getAttribute('href'),'./well-folder/');assert.equal(await page.locator('#wellFolderEntry').getAttribute('target'),'_blank');await page.waitForFunction(()=>window.G?.bhaBuilder&&window.GX_READY);
 const blocked = await page.evaluate(async () => {
   const game = GX.witsml;
   const rtoc = await import('./rtoc.js');
   const dashboard = await import('./wdash.js');
   let injectedCalls = 0;
   const outcomes = [];
   for (const attempt of [
     () => game.call('WMLS_GetVersion'),
     () => rtoc.useTransport(() => { injectedCalls++; }),
     () => { dashboard.open(); return GX.witsml.callRetry('WMLS_GetVersion'); }
   ]) {
     try { await attempt(); outcomes.push(false); }
     catch (err) { outcomes.push(err.closed === true); }
   }
   dashboard.close();
   return outcomes.every(Boolean) && injectedCalls === 0;
 });
 assert.ok(blocked);
 assert.deepEqual(attemptedFeedRequests, []);
 results.push({width,check:'All drilling WITSML transports refuse locally with stored credentials; zero WITSML requests'});
 const position=await page.evaluate(()=>G.cam.position.toArray());await page.evaluate(()=>G.bhaBuilder.enter());await page.waitForFunction(()=>G.bhaBuilder.active);await page.locator('[data-action="example"]').click();assert.equal(await page.locator('#bha-builder-ui tbody tr').count(),12);await page.keyboard.press('Escape');await page.waitForFunction(()=>!G.bhaBuilder.active);
 const restored=await page.evaluate(()=>G.cam.position.toArray());position.forEach((v,i)=>assert.ok(Math.abs(v-restored[i])<1e-6));
 await page.evaluate(async()=>{const dd=window.DDCAB||await import('./ddcab.js?v=r2');dd.open();});await page.locator('#ddc [data-bha-context]').click();await page.waitForFunction(()=>G.bhaBuilder.active);await page.keyboard.press('Escape');await page.waitForFunction(()=>!G.bhaBuilder.active);assert.equal(await page.locator('#ddc').isVisible(),true);
 await page.evaluate(()=>{window.DDCAB.close();(window.GX?.start||window.dwStart).show();});await page.locator('#start .tiles > button').first().waitFor();const menu=await page.locator('#start .tiles > button').allTextContents();assert.match(menu[0],/Plan/);assert.match(menu[1],/Drill/);
 assert.equal(await page.locator('#seam3dEntry,#stSeam3d,#setSeam3d,script[src*="seam-3d/launch.js"]').count(),0);
 assert.equal(await page.locator('#start .tiles [data-go="seam3d"]').count(),0);
 await page.locator('#start .tiles [data-go="grp:drill"]').click();
 const seamTile=page.locator('#start .tiles [data-go="seam3d"]');
 assert.match(await seamTile.innerText(),/Seam 3D/);
 const viewerPromise=context.waitForEvent('page');
 await seamTile.click();
 const viewer=await viewerPromise;
 await viewer.waitForURL(preview+'/seam-3d/');
 await viewer.locator('canvas').waitFor();
 await viewer.waitForFunction(()=>document.querySelector('canvas').width>300);
 assert.equal(await viewer.locator('#fallback').isHidden(),true);
 assert.equal(await viewer.locator('.measure strong').textContent(),'2.00 m');
 const canvas=viewer.locator('#view canvas');
 const readZoom=(value)=>viewer.waitForFunction(v=>document.querySelector('#zoom-level')?.value===v,value);
 const box=await canvas.boundingBox();
 const clip={x:box.x+box.width*.2,y:box.y+box.height*.28,width:box.width*.6,height:box.height*.44};
 await viewer.locator('#zoom-in').waitFor();
 await readZoom('100%');
 const capture=()=>viewer.screenshot({clip});
 const beforeZoom=await capture();
 const changeZoom=(id)=>width<520?viewer.locator('#'+id).tap():viewer.locator('#'+id).click();
 await changeZoom('zoom-in');await readZoom('125%');
 assert.notDeepEqual(await capture(),beforeZoom);
 await changeZoom('zoom-out');await readZoom('100%');
 const beforeGesture=await capture();
 if(width<520){
   const session=await context.newCDPSession(viewer);
   const x=box.x+box.width/2,y=box.y+box.height/2;
   const fingers=r=>[{x:x-r,y,id:0},{x:x+r,y,id:1}];
   await session.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:fingers(32)});
   await session.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:fingers(48)});
   await session.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
   await session.detach();
 }else{
   await canvas.hover();await viewer.mouse.wheel(0,-135);
 }
 await viewer.waitForFunction(()=>parseInt(document.querySelector('#zoom-level').value,10)>100);
 assert.notDeepEqual(await capture(),beforeGesture);
 assert.equal(await viewer.evaluate(()=>visualViewport.scale),1);
 await viewer.locator('#reset').click();await readZoom('100%');
 for(const id of ['section','target','roof','reset']) {
   await viewer.locator('#'+id).click();
 }
 assert.equal(await viewer.locator('#orbit').getAttribute('aria-pressed'),'true');
 assert.equal(await viewer.locator('#target').getAttribute('aria-pressed'),'false');
 assert.equal(await viewer.locator('#roof').getAttribute('aria-pressed'),'false');
 assert.equal(await viewer.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true);
 const seam=await viewer.evaluate(async()=>{
  const m=await import('./model.mjs');
  return m.roof(7,5)-m.target(7,5);
 });
 assert.ok(Math.abs(seam-2)<1e-10);
 await viewer.locator('#target').click();await viewer.locator('#roof').click();
 await viewer.locator('#fly').click();
 await viewer.waitForFunction(()=>Number(document.querySelector('#timeline').value)>8);
 await viewer.getByRole('button',{name:'Pause fly-through',exact:true}).click();
 assert.equal(await viewer.locator('#fly').getAttribute('aria-pressed'),'true');
 const buildFrame=await capture();
 await viewer.locator('#timeline').evaluate(el=>{
   el.value=630;el.dispatchEvent(new Event('input',{bubbles:true}));
 });
 await viewer.waitForFunction(()=>document.querySelector('#phase').textContent==='In-seam lateral');
 assert.equal(await viewer.locator('#roof-clearance').textContent(),'2.00 m below roof');
 assert.match(await viewer.locator('#true-dip').textContent(),/^\d+\.\d°$/);
 assert.match(await viewer.locator('#along-dip').textContent(),/° (uphill|downhill|level)$/);
 assert.notDeepEqual(await capture(),buildFrame);
 assert.equal(await viewer.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true);
 await viewer.screenshot({path:'release-evidence/seam-3d-flight-'+width+'.png'});
 await viewer.locator('#reset').click();
 assert.equal(await viewer.locator('#flight-hud').isHidden(),true);
 await viewer.screenshot({path:'release-evidence/seam-3d-'+width+'.png'});
 await viewer.close();
 await page.locator('#start .tiles [data-go="back"]').click();
 results.push({width,check:'Seam 3D Drill tab launcher, 3D canvas, 2 m offset, tap and gesture zoom, moving fly-through, blue demo plan and geological dip readouts'});
 await page.screenshot({path:'release-evidence/menu-'+width+'.png'});assert.deepEqual(errors,[]);results.push({width,check:'Actual game and DD BHA open/restore; Plan-before-Drill preserved'});
 await page.locator('#start .tiles > button').first().click();await page.locator('#start .tiles [data-go="edm"]').click();
 await page.locator('#edmdrb').click();await page.waitForFunction(()=>window.GX?.edmmap?.fieldCheck?.report());
 const field=await page.evaluate(()=>GX.edmmap.fieldCheck.report());assert.equal(field.status,'INCOMPLETE');assert.equal(field.assessedPairs,0);assert.equal(field.referenceTrajectories.length,4);assert.ok(field.referenceTrajectories.every(p=>p.kind==='PLANNED'));assert.ok(Math.abs(field.center.E-805279.555996779)<1e-6);assert.ok(Math.abs(field.center.N-7255911.811970977)<1e-6);assert.equal(field.center.crs.datum,'GDA2020');
 assert.match(await page.locator('#edmmap').innerText(),/No offset comparison was possible/);assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true);await page.screenshot({path:'release-evidence/edm-field-'+width+'.png'});assert.deepEqual(errors,[]);results.push({width,check:'Actual supplied DR101L EDM source opens at its grid coordinates; four planned branches; no loaded offsets honestly remains incomplete',status:field.status,center:field.center,errors});await context.close();
}await writeFile('release-evidence/browser-results.json',JSON.stringify({passed:true,preview,results,mode:'Actual unpublished deploy in clean browsers; no live credentials or source interception; writes/API calls blocked.'},null,2)+'\n');console.log('PASS unpublished preview on desktop and phone');
}finally{await browser.close();}
