// The members of System.Site that read the current site, called outside a site: what each gives or throws.
List<String> out = new List<String>();
try { out.add('getAdminEmail ' + Site.getAdminEmail()); } catch (Exception e) { out.add('getAdminEmail ' + e.getTypeName() + ' ' + e.getMessage()); }
try { out.add('getAdminId ' + Site.getAdminId()); } catch (Exception e) { out.add('getAdminId ' + e.getTypeName() + ' ' + e.getMessage()); }
try { out.add('getBaseCustomUrl ' + Site.getBaseCustomUrl()); } catch (Exception e) { out.add('getBaseCustomUrl ' + e.getTypeName() + ' ' + e.getMessage()); }
try { out.add('getBaseRequestUrl ' + Site.getBaseRequestUrl()); } catch (Exception e) { out.add('getBaseRequestUrl ' + e.getTypeName() + ' ' + e.getMessage()); }
try { out.add('getBaseSecureUrl ' + Site.getBaseSecureUrl()); } catch (Exception e) { out.add('getBaseSecureUrl ' + e.getTypeName() + ' ' + e.getMessage()); }
try { out.add('getBaseUrl ' + Site.getBaseUrl()); } catch (Exception e) { out.add('getBaseUrl ' + e.getTypeName() + ' ' + e.getMessage()); }
try { out.add('getDomain ' + Site.getDomain()); } catch (Exception e) { out.add('getDomain ' + e.getTypeName() + ' ' + e.getMessage()); }
try { out.add('getErrorDescription ' + Site.getErrorDescription()); } catch (Exception e) { out.add('getErrorDescription ' + e.getTypeName() + ' ' + e.getMessage()); }
try { out.add('getErrorMessage ' + Site.getErrorMessage()); } catch (Exception e) { out.add('getErrorMessage ' + e.getTypeName() + ' ' + e.getMessage()); }
try { out.add('getMasterLabel ' + Site.getMasterLabel()); } catch (Exception e) { out.add('getMasterLabel ' + e.getTypeName() + ' ' + e.getMessage()); }
try { out.add('getOriginalUrl ' + Site.getOriginalUrl()); } catch (Exception e) { out.add('getOriginalUrl ' + e.getTypeName() + ' ' + e.getMessage()); }
try { out.add('getSiteType ' + Site.getSiteType()); } catch (Exception e) { out.add('getSiteType ' + e.getTypeName() + ' ' + e.getMessage()); }
try { out.add('getTemplate ' + Site.getTemplate()); } catch (Exception e) { out.add('getTemplate ' + e.getTypeName() + ' ' + e.getMessage()); }
try { out.add('isRegistrationEnabled ' + Site.isRegistrationEnabled()); } catch (Exception e) { out.add('isRegistrationEnabled ' + e.getTypeName() + ' ' + e.getMessage()); }
try { out.add('isValidUsername ' + Site.isValidUsername('nobody@example.com')); } catch (Exception e) { out.add('isValidUsername ' + e.getTypeName() + ' ' + e.getMessage()); }
try { out.add('isValidUsername null ' + Site.isValidUsername(null)); } catch (Exception e) { out.add('isValidUsername null ' + e.getTypeName() + ' ' + e.getMessage()); }
try { Site.setPortalUserAsAuthProvider(new User(), null); out.add('setPortalUserAsAuthProvider ok'); } catch (Exception e) { out.add('setPortalUserAsAuthProvider ' + e.getTypeName() + ' ' + e.getMessage()); }
for (String s : out) System.debug(s);
