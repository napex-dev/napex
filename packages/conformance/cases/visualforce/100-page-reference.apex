List<String> out = new List<String>();
PageReference p = new PageReference('/apex/Sb_Page?id=001000000000000AAA&mode=edit');
out.add('url ' + p.getUrl());
out.add('params ' + p.getParameters());
p.getParameters().put('extra', 'x y');
out.add('after put ' + p.getParameters().get('extra') + ' ' + p.getUrl());
out.add('redirect ' + p.getRedirect());
p.setRedirect(true);
out.add('redirect after ' + p.getRedirect());
PageReference named = Page.Sb_Page;
out.add('page ' + named.getUrl());
named.getParameters().put('a', 'b');
out.add('page param ' + named.getUrl());
PageReference current = System.currentPageReference();
out.add('current ' + current);
PageReference plain = new PageReference('/home');
out.add('plain ' + plain.getUrl() + ' ' + plain.getParameters().size());
try { new PageReference((String) null); out.add('null url ok'); } catch (Exception e) { out.add('null url ' + e.getTypeName() + ' ' + e.getMessage()); }
for (String s : out) System.debug(s);
