Savepoint sbSp = Database.setSavepoint();
List<String> out = new List<String>();
Flow.Interview.Sb_Make_Trig interview = new Flow.Interview.Sb_Make_Trig(new Map<String, Object>{ 'vNote' => 'from-flow' });
try { out.add('before start ' + interview.getVariableValue('vRecordId')); } catch (Exception e) { out.add('before start ' + e.getTypeName() + ' ' + e.getMessage()); }
interview.start();
Object rid = interview.getVariableValue('vRecordId');
out.add('record id set ' + (rid != null) + ' instanceof String ' + (rid instanceof String));
out.add('rows ' + [SELECT COUNT() FROM Task WHERE Subject = 'from-flow']);
out.add('input readable ' + interview.getVariableValue('vNote'));
out.add('typed output ' + (interview.vRecordId == rid));
Flow.Interview dyn = Flow.Interview.createInterview('Sb_Make_Trig', new Map<String, Object>{ 'vNote' => 'dynamic' });
dyn.start();
out.add('dynamic rows ' + [SELECT COUNT() FROM Task WHERE Subject = 'dynamic']);
Flow.Interview.Sb_Make_Trig empty = new Flow.Interview.Sb_Make_Trig(new Map<String, Object>());
empty.start();
out.add('no input rows ' + [SELECT COUNT() FROM Task WHERE Subject = null AND Id = :(Id) empty.getVariableValue('vRecordId')]);
try { new Flow.Interview.Sb_Make_Trig(new Map<String, Object>{ 'nope' => 1 }).start(); out.add('unknown input ok'); }
catch (Exception e) { out.add('unknown input ' + e.getTypeName() + ' ' + e.getMessage()); }
try { Flow.Interview.createInterview('Sb_No_Such_Flow', new Map<String, Object>()); out.add('missing flow ok'); }
catch (Exception e) { out.add('missing flow ' + e.getTypeName() + ' ' + e.getMessage()); }
for (String s : out) System.debug(s);
Database.rollback(sbSp);
