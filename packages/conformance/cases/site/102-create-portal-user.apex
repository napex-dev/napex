List<String> out = new List<String>();
try { out.add('createPortalUser ' + Site.createPortalUser(new User(), null, 'pw')); } catch (Exception e) { out.add('createPortalUser ' + e.getTypeName() + ' ' + e.getMessage()); }
try { out.add('createPortalUser4 ' + Site.createPortalUser(new User(), null, 'pw', false)); } catch (Exception e) { out.add('createPortalUser4 ' + e.getTypeName() + ' ' + e.getMessage()); }
try { out.add('createExternalUser2 ' + Site.createExternalUser(new User(), null)); } catch (Exception e) { out.add('createExternalUser2 ' + e.getTypeName() + ' ' + e.getMessage()); }
try { out.add('createExternalUser4 ' + Site.createExternalUser(new User(), null, 'pw', false)); } catch (Exception e) { out.add('createExternalUser4 ' + e.getTypeName() + ' ' + e.getMessage()); }
for (String s : out) System.debug(s);
