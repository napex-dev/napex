// A Decision's Starts With and Ends With on texts, against a variable and against the literal 'Ab': letter case, spaces, the empty and the null text on either side.
// Sb_Op_Text adds sw, ew, swAb, ewAb to vOut for each condition that is met.
List<String> texts = new List<String>{ 'abxx', 'ABxx', 'xxab', 'xxAB', 'ab', 'xaby', 'a', 'ab', 'ab', ' ab ', 'ab ', ' ab', 'ab ', 'ÆBLE', 'straße', 'ab', '', null, null, '', '', null, 'ab', '  ', 'ab', 'xab', 'ab', 'a b', ' ab', 'ab', 'a  b', 'a\tb\n' };
List<String> parts = new List<String>{ 'ab', 'ab', 'ab', 'ab', 'abc', 'ab', 'ab', 'AB', '', 'ab', 'ab', 'ab', 'ab ', 'æb', 'SSE', null, 'ab', 'ab', null, '', null, '', ' ', ' ', 'ab ', ' ab', ' b', ' b', ' a', 'ab\t', 'a b', 'b' };
for (Integer i = 0; i < texts.size(); i++) {
    String label = '[' + texts[i] + '] [' + parts[i] + ']';
    try {
        Flow.Interview f = Flow.Interview.createInterview('Sb_Op_Text', new Map<String, Object>{ 'vText' => texts[i], 'vPart' => parts[i] });
        f.start();
        System.debug(label + ' ' + f.getVariableValue('vOut') + ' [' + f.getVariableValue('vText') + '] [' + f.getVariableValue('vPart') + ']');
    } catch (Exception e) { System.debug(label + ' ' + e.getTypeName() + ' ' + e.getMessage()); }
}
