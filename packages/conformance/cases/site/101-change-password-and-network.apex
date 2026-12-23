List<String> out = new List<String>();
try { PageReference p = Site.changePassword('newPass123!', 'newPass123!', 'old'); out.add('changePassword ' + (p == null ? 'null' : p.getUrl())); } catch (Exception e) { out.add('changePassword ' + e.getTypeName() + ' ' + e.getMessage()); }
try { PageReference p = Site.changePassword('a', 'b', null); out.add('changePassword mismatch ' + (p == null ? 'null' : p.getUrl())); } catch (Exception e) { out.add('changePassword mismatch ' + e.getTypeName() + ' ' + e.getMessage()); }
try { PageReference p = Site.changePassword(null, null, null); out.add('changePassword nulls ' + (p == null ? 'null' : p.getUrl())); } catch (Exception e) { out.add('changePassword nulls ' + e.getTypeName() + ' ' + e.getMessage()); }
try { PageReference p = Network.communitiesLanding(); out.add('communitiesLanding ' + (p == null ? 'null' : p.getUrl())); } catch (Exception e) { out.add('communitiesLanding ' + e.getTypeName() + ' ' + e.getMessage()); }
try { PageReference p = Network.forwardToAuthPage(null, null); out.add('forwardToAuthPage ' + (p == null ? 'null' : p.getUrl())); } catch (Exception e) { out.add('forwardToAuthPage ' + e.getTypeName() + ' ' + e.getMessage()); }
try { PageReference p = Network.forwardToAuthPage('/home', 'popup'); out.add('forwardToAuthPage args ' + (p == null ? 'null' : p.getUrl())); } catch (Exception e) { out.add('forwardToAuthPage args ' + e.getTypeName() + ' ' + e.getMessage()); }
try { out.add('getNetworkId ' + Network.getNetworkId()); } catch (Exception e) { out.add('getNetworkId ' + e.getTypeName() + ' ' + e.getMessage()); }
try { Site.setExperienceId('exp1'); out.add('setExperienceId ok'); } catch (Exception e) { out.add('setExperienceId ' + e.getTypeName() + ' ' + e.getMessage()); }
try { out.add('isPasswordExpired ' + Site.isPasswordExpired()); } catch (Exception e) { out.add('isPasswordExpired ' + e.getTypeName() + ' ' + e.getMessage()); }
for (String s : out) System.debug(s);
