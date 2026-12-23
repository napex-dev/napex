List<String> out = new List<String>();
try { out.add('email_us ' + Label.site.email_us); } catch (Exception e) { out.add('email_us ' + e.getTypeName() + ' ' + e.getMessage()); }
try { out.add('forgot_password ' + Label.site.forgot_password); } catch (Exception e) { out.add('forgot_password ' + e.getTypeName() + ' ' + e.getMessage()); }
try { out.add('login ' + Label.site.login); } catch (Exception e) { out.add('login ' + e.getTypeName() + ' ' + e.getMessage()); }
try { out.add('submit ' + Label.site.submit); } catch (Exception e) { out.add('submit ' + e.getTypeName() + ' ' + e.getMessage()); }
try { out.add('in concat ' + String.format('{0}!', new List<String>{ Label.site.username })); } catch (Exception e) { out.add('username ' + e.getTypeName() + ' ' + e.getMessage()); }
try { out.add('sys ' + System.Label.site.password); } catch (Exception e) { out.add('sys ' + e.getTypeName() + ' ' + e.getMessage()); }
for (String s : out) System.debug(s);
