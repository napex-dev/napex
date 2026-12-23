// Sb_Is_Blank (autolaunched): a Decision with IsBlank true and IsBlank false on vText or vBool, picked by vKind.
// The output vOut is blank (IsBlank true is met), notblank (IsBlank false is met) or neither.
// What does each do with a null, an empty text, a text of spaces, a text, and a true, false or unset checkbox?
List<String> out = new List<String>();
for (Object v : new List<Object>{ null, '', ' ', 'x' }) {
    try {
        Flow.Interview i = Flow.Interview.createInterview('Sb_Is_Blank', new Map<String, Object>{ 'vKind' => 'text', 'vText' => v });
        i.start();
        out.add('text [' + v + '] ' + i.getVariableValue('vOut'));
    } catch (Exception e) {
        out.add('text [' + v + '] ' + e.getTypeName() + ' ' + e.getMessage());
    }
}
for (Object v : new List<Object>{ null, true, false }) {
    try {
        Flow.Interview i = Flow.Interview.createInterview('Sb_Is_Blank', new Map<String, Object>{ 'vKind' => 'bool', 'vBool' => v });
        i.start();
        out.add('bool [' + v + '] ' + i.getVariableValue('vOut'));
    } catch (Exception e) {
        out.add('bool [' + v + '] ' + e.getTypeName() + ' ' + e.getMessage());
    }
}
for (String s : out) System.debug(s);
