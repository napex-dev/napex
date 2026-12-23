List<String> out = new List<String>();
Act_Typed.calls = 0;
Flow.Interview a = Flow.Interview.createInterview('Sb_Act_Auto_Typed', new Map<String, Object>{ 'vName' => 'ab' });
a.start();
out.add('A text ' + a.getVariableValue('vText') + ' total ' + a.getVariableValue('vTotal') + ' calls ' + Act_Typed.calls);
Object total = a.getVariableValue('vTotal');
out.add('B total type ' + (total instanceof Decimal) + ' ' + (total instanceof Integer));
Flow.Interview c = Flow.Interview.createInterview('Sb_Act_Auto_Typed', new Map<String, Object>());
try { c.start(); out.add('C ok text ' + c.getVariableValue('vText') + ' calls ' + Act_Typed.calls); }
catch (Exception e) { out.add('C ' + e.getTypeName() + ' ' + e.getMessage() + ' calls ' + Act_Typed.calls); }
for (String s : out) System.debug(s);
