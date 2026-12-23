List<String> out = new List<String>();
String accId = '';
try { Site.createExternalUser(new User(), accId, null); out.add('empty id null pw ok'); } catch (Exception e) { out.add('empty id null pw ' + e.getTypeName() + ' ' + e.getMessage()); }
try { Site.createExternalUser(new User(), accId, 'pw'); out.add('empty id pw ok'); } catch (Exception e) { out.add('empty id pw ' + e.getTypeName() + ' ' + e.getMessage()); }
try { Site.createExternalUser(new User(), String.valueOf(UserInfo.getUserId()), null); out.add('valueOf id null pw ok'); } catch (Exception e) { out.add('valueOf id null pw ' + e.getTypeName() + ' ' + e.getMessage()); }
try { Site.createExternalUser(new User(), 'abc', null); out.add('bad id null pw ok'); } catch (Exception e) { out.add('bad id null pw ' + e.getTypeName() + ' ' + e.getMessage()); }
try { Site.createExternalUser(new User(), (String) null, null); out.add('null id null pw ok'); } catch (Exception e) { out.add('null id null pw ' + e.getTypeName() + ' ' + e.getMessage()); }
for (String s : out) System.debug(s);
