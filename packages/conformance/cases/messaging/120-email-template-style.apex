List<String> out = new List<String>();
EmailTemplate t = new EmailTemplate(Name = 'Tmpl', DeveloperName = 'Sb_Tmpl_s1', TemplateType = 'text', FolderId = UserInfo.getUserId(), Subject = 'Hello', Body = 'Body');
insert t;
EmailTemplate r = [SELECT TemplateStyle, TemplateType, IsActive, UiType, Encoding FROM EmailTemplate WHERE Id = :t.Id];
out.add('style=' + r.TemplateStyle + ' type=' + r.TemplateType + ' active=' + r.IsActive + ' ui=' + r.UiType + ' encoding=' + r.Encoding);
EmailTemplate h = new EmailTemplate(Name = 'Tmpl2', DeveloperName = 'Sb_Tmpl_s2', TemplateType = 'html', FolderId = UserInfo.getUserId(), Subject = 'Hello', HtmlValue = '<p>x</p>', Body = 'x');
try { insert h; out.add('html style=' + [SELECT TemplateStyle FROM EmailTemplate WHERE Id = :h.Id].TemplateStyle); } catch (Exception e) { out.add('html ' + e.getTypeName() + ' ' + e.getMessage()); }
EmailTemplate s = new EmailTemplate(Name = 'Tmpl3', DeveloperName = 'Sb_Tmpl_s3', TemplateType = 'text', TemplateStyle = 'none', FolderId = UserInfo.getUserId(), Subject = 'Hello', Body = 'Body');
try { insert s; out.add('explicit style=' + [SELECT TemplateStyle FROM EmailTemplate WHERE Id = :s.Id].TemplateStyle); } catch (Exception e) { out.add('explicit ' + e.getTypeName() + ' ' + e.getMessage()); }
delete [SELECT Id FROM EmailTemplate WHERE DeveloperName LIKE 'Sb_Tmpl_s%'];
for (String x : out) System.debug(x);
