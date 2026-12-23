List<String> out = new List<String>();
Flow.Interview.Sb_Act_Fail a = new Flow.Interview.Sb_Act_Fail(new Map<String, Object>{ 'vIn' => 'x' });
try { a.start(); out.add('A no exception'); }
catch (Exception e) { out.add('A ' + e.getTypeName() + ' ' + e.getMessage()); }
out.add('B reached ' + a.getVariableValue('vReached'));
for (String s : out) System.debug(s);
