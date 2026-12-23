List<String> out = new List<String>();
Flow.Interview.Sb_Act_Typed a = new Flow.Interview.Sb_Act_Typed(new Map<String, Object>{ 'vName' => 'ab', 'vTimes' => 3, 'vLoud' => true });
a.start();
out.add('A text ' + a.getVariableValue('vText') + ' total ' + a.getVariableValue('vTotal'));
Flow.Interview b = Flow.Interview.createInterview('Sb_Act_Typed', new Map<String, Object>{ 'vName' => 'cd' });
b.start();
out.add('B text ' + b.getVariableValue('vText') + ' total ' + b.getVariableValue('vTotal'));
Object total = a.getVariableValue('vTotal');
out.add('C total type ' + (total instanceof Decimal) + ' ' + (total instanceof Integer));
Flow.Interview c = Flow.Interview.createInterview('Sb_Act_Typed', new Map<String, Object>{ 'vTimes' => 2 });
try { c.start(); out.add('D ok text ' + c.getVariableValue('vText')); }
catch (Exception e) { out.add('D ' + e.getTypeName() + ' ' + e.getMessage()); }
for (String s : out) System.debug(s);
