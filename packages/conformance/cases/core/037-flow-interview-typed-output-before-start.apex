List<String> out = new List<String>();
Flow.Interview.Sb_Make_Trig interview = new Flow.Interview.Sb_Make_Trig(new Map<String, Object>{ 'vNote' => 'never-started' });
try { out.add('typed before start ' + interview.vRecordId); } catch (Exception e) { out.add('typed before start ' + e.getTypeName() + ' ' + e.getMessage()); }
try { out.add('unknown before start ' + interview.getVariableValue('nope')); } catch (Exception e) { out.add('unknown before start ' + e.getTypeName() + ' ' + e.getMessage()); }
interview.start();
try { out.add('unknown after start ' + interview.getVariableValue('nope')); } catch (Exception e) { out.add('unknown after start ' + e.getTypeName() + ' ' + e.getMessage()); }
for (String s : out) System.debug(s);
Database.rollback(Database.setSavepoint());
