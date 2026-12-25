// A flow's Add on a text variable with a default, and on a text collection that is empty or filled; then with nothing to add.
String run(String api, String name, Map<String, Object> inputs) {
    try {
        Flow.Interview f = Flow.Interview.createInterview(api, inputs);
        f.start();
        Object out = f.getVariableValue(name);
        return out instanceof List<Object> ? ((List<Object>) out).size() + ' ' + out : '' + out;
    } catch (Exception e) {
        return e.getTypeName() + ' ' + e.getMessage();
    }
}
System.debug('1 default ' + run('Sb_Add_Default', 'vDefault', new Map<String, Object>{ 'vMore' => 'a' }));
System.debug('2 default nothing to add ' + run('Sb_Add_Default', 'vDefault', new Map<String, Object>()));
System.debug('3 empty collection ' + run('Sb_Add_List', 'vList', new Map<String, Object>{ 'vMore' => 'a' }));
System.debug('4 emptied collection ' + run('Sb_Add_List', 'vList', new Map<String, Object>{ 'vList' => new List<String>(), 'vMore' => 'a' }));
System.debug('5 filled collection ' + run('Sb_Add_List', 'vList', new Map<String, Object>{ 'vList' => new List<String>{ 'x' }, 'vMore' => 'a' }));
System.debug('6 filled collection null to add ' + run('Sb_Add_List', 'vList', new Map<String, Object>{ 'vList' => new List<String>{ 'x' }, 'vMore' => null }));
System.debug('7 empty collection null to add ' + run('Sb_Add_List', 'vList', new Map<String, Object>()));
