List<String> out = new List<String>();
Flow.Interview.Sb_Inactive_Obsolete obs = new Flow.Interview.Sb_Inactive_Obsolete(new Map<String, Object>());
try { obs.start(); out.add('obsolete started ' + obs.getVariableValue('vOut')); }
catch (Exception e) { out.add('obsolete ' + e.getTypeName() + ' ' + e.getMessage()); }
Flow.Interview.Sb_Inactive_Draft dft = new Flow.Interview.Sb_Inactive_Draft(new Map<String, Object>());
try { dft.start(); out.add('draft started ' + dft.getVariableValue('vOut')); }
catch (Exception e) { out.add('draft ' + e.getTypeName() + ' ' + e.getMessage()); }
try { Flow.Interview.createInterview('Sb_Inactive_Obsolete', new Map<String, Object>()).start(); out.add('dynamic obsolete started'); }
catch (Exception e) { out.add('dynamic obsolete ' + e.getTypeName() + ' ' + e.getMessage()); }
for (String s : out) System.debug(s);
