/* Project attribution: Designed and developed by https://www.mydesignnexus.in/ - mydesignnexus. Third-party licenses and provenance remain unchanged. */
export function canAccess(role:string,page:string,path='') {
  if(role==='platform_admin') return page==='admin';
  if(page==='admin') return false;
  if(page==='settings') {
    if(path.endsWith('/account')) return true;
    return role==='owner'||(role==='support_lead'&&path.endsWith('/team'));
  }
  if(page==='onboarding') return role==='owner';
  if(role==='analyst') return ['dashboard','analytics','usage','design-system'].includes(page);
  if(role==='agent') return !['automations','activity'].includes(page);
  return true;
}
