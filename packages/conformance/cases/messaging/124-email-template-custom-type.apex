List<String> out = new List<String>();
EmailTemplate t = new EmailTemplate(Name = 'Tmpl', DeveloperName = 'Sb_Cust_s1', TemplateType = 'custom', FolderId = UserInfo.getUserId(), IsActive = true, Subject = 'Hello', HtmlValue = '<p>x</p>', Body = 'Body');
insert t;
out.add('in memory style=' + t.TemplateStyle + ' ui=' + t.UiType);
EmailTemplate r = [SELECT TemplateStyle, TemplateType, IsActive, UiType, Encoding, BrandTemplateId, HtmlValue, Body FROM EmailTemplate WHERE Id = :t.Id];
out.add('style=' + r.TemplateStyle + ' type=' + r.TemplateType + ' active=' + r.IsActive + ' ui=' + r.UiType + ' encoding=' + r.Encoding + ' brand=' + r.BrandTemplateId + ' html=' + r.HtmlValue + ' body=' + r.Body);
EmailTemplate s = new EmailTemplate(Name = 'Tmpl2', DeveloperName = 'Sb_Cust_s2', TemplateType = 'custom', TemplateStyle = 'none', FolderId = UserInfo.getUserId(), Subject = 'Hello', Body = 'Body');
try { insert s; out.add('explicit style=' + [SELECT TemplateStyle, UiType FROM EmailTemplate WHERE Id = :s.Id].TemplateStyle); } catch (Exception e) { out.add('explicit ' + e.getTypeName() + ' ' + e.getMessage()); }
delete [SELECT Id FROM EmailTemplate WHERE DeveloperName LIKE 'Sb_Cust_s%'];
for (String x : out) System.debug(x);
