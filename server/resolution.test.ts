/* Project attribution: Designed and developed by https://www.mydesignnexus.in/ - mydesignnexus. Third-party licenses and provenance remain unchanged. */
import {describe,it,expect} from 'vitest';
import {resolutionDecision,isConfirmation,normalizeResolutionOutcome,verificationEvidence,type ResolutionEvidence} from './resolution';
const now=new Date('2026-12-03T12:00:00Z');
const base:ResolutionEvidence={outcome:'order_status',lane:'resolved',handledBy:'ai',hasHumanMessage:false,lastMessageAt:new Date('2026-12-01T12:00:00Z'),confirmed:false,reopened:false};
describe('resolution eligibility',()=>{
 it('counts a defined AI outcome after 24h',()=>expect(resolutionDecision(base,now).billable).toBe(true));
 it('never bills human participation',()=>expect(resolutionDecision({...base,hasHumanMessage:true},now).billable).toBe(false));
 it('never bills mixed handling',()=>expect(resolutionDecision({...base,handledBy:'mixed'},now).billable).toBe(false));
 it('never bills needs-human',()=>expect(resolutionDecision({...base,lane:'needs_human'},now).billable).toBe(false));
 it('never bills unknown outcomes',()=>expect(resolutionDecision({...base,outcome:'thanks'},now).billable).toBe(false));
 it('waits 24h without confirmation',()=>expect(resolutionDecision({...base,lastMessageAt:now},now).billable).toBe(false));
	 it('counts confirmation only with established outcome',()=>expect(resolutionDecision({...base,lastMessageAt:now,confirmed:true},now).billable).toBe(true));
	 it('rejects standalone thanks',()=>expect(resolutionDecision({...base,outcome:null,confirmed:true},now).billable).toBe(false));
	 it('normalizes verified order markers without dropping verification evidence',()=>{
	  const outcome='verified_order:customer-1';
	  expect(normalizeResolutionOutcome(outcome)).toBe('order_status');
	  expect(verificationEvidence(outcome)).toBe('customer-1');
	  const decision=resolutionDecision({...base,outcome});
	  expect(decision.billable).toBe(true);
	  expect(decision.reason).toContain('Verification evidence: customer customer-1.');
	 });
	 it('revokes reopened topic',()=>expect(resolutionDecision({...base,reopened:true},now).billable).toBe(false));
 it.each(['thanks','Thank you!','धन्यवाद','ಧನ್ಯವಾದಗಳು','4 stars','5'])('recognizes confirmation %s',body=>expect(isConfirmation(body)).toBe(true));
 it.each(['thanks but my order is missing','1 star','hello'])('does not accept unrelated/negative %s',body=>expect(isConfirmation(body)).toBe(false));
});
