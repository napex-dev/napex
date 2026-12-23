List<String> out = new List<String>();
try { Site.createExternalUser(new User(), null, 'pw'); out.add('createExternalUser ok'); } catch (Site.ExternalUserCreateException e) { out.add('ExternalUserCreateException ' + e.getMessage() + ' ' + e.getDisplayMessages()); } catch (Exception e) { out.add('createExternalUser ' + e.getTypeName() + ' ' + e.getMessage()); }
try { out.add('forgotPassword ' + Site.forgotPassword('nobody@example.com')); } catch (Exception e) { out.add('forgotPassword ' + e.getTypeName() + ' ' + e.getMessage()); }
try { out.add('login ' + Site.login('nobody@example.com', 'pw', null)); } catch (Exception e) { out.add('login ' + e.getTypeName() + ' ' + e.getMessage()); }
try { out.add('getName ' + Site.getName()); } catch (Exception e) { out.add('getName ' + e.getTypeName() + ' ' + e.getMessage()); }
try { out.add('getSiteId ' + Site.getSiteId()); } catch (Exception e) { out.add('getSiteId ' + e.getTypeName() + ' ' + e.getMessage()); }
try { out.add('isLoginEnabled ' + Site.isLoginEnabled()); } catch (Exception e) { out.add('isLoginEnabled ' + e.getTypeName() + ' ' + e.getMessage()); }
try { out.add('getPathPrefix ' + Site.getPathPrefix()); } catch (Exception e) { out.add('getPathPrefix ' + e.getTypeName() + ' ' + e.getMessage()); }
for (String s : out) System.debug(s);
