// Sb_Eq_Null (autolaunched): a Decision with EqualTo and NotEqualTo of vText and vText2, vNum and vNum2, or vBool and vBool2, picked by vKind.
// The output vOut is eq (EqualTo is met), ne (NotEqualTo is met) or neither. What does each do with a null on the left, the right or both sides?
List<String> out = new List<String>();
List<Object> texts = new List<Object>{ null, 'a', 'A', 'b', '' };
List<Object> nums = new List<Object>{ null, 1.5, 0, 2 };
List<Object> bools = new List<Object>{ null, true, false };
Map<String, List<Object>> values = new Map<String, List<Object>>{ 'text' => texts, 'num' => nums, 'bool' => bools };
Map<String, String> names = new Map<String, String>{ 'text' => 'vText', 'num' => 'vNum', 'bool' => 'vBool' };
for (String kind : new List<String>{ 'text', 'num', 'bool' }) {
    for (Object l : values.get(kind)) {
        for (Object r : values.get(kind)) {
            Map<String, Object> inputs = new Map<String, Object>{ 'vKind' => kind };
            inputs.put(names.get(kind), l);
            inputs.put(names.get(kind) + '2', r);
            try {
                Flow.Interview i = Flow.Interview.createInterview('Sb_Eq_Null', inputs);
                i.start();
                out.add(kind + ' [' + l + '] [' + r + '] ' + i.getVariableValue('vOut'));
            } catch (Exception e) {
                out.add(kind + ' [' + l + '] [' + r + '] ' + e.getTypeName() + ' ' + e.getMessage());
            }
        }
    }
}
for (String s : out) System.debug(s);
