@IsTest
private class Tst_StubRefusals {
  @IsTest static void nullArguments() {
    try { Object o = Test.createStub(null, new Stb_Provider(null)); Stb_Log.add('ok ' + (o == null)); } catch (Exception e) { Stb_Log.add(Stb_Log.err(e)); }
    try { Object o = Test.createStub(Stb_Service.class, null); Stb_Log.add('ok ' + (o == null)); } catch (Exception e) { Stb_Log.add(Stb_Log.err(e)); }
    try { Stb_Service s = (Stb_Service) Test.createStub(Stb_Service.class, null); s.count(); Stb_Log.add('called'); } catch (Exception e) { Stb_Log.add(Stb_Log.err(e)); }
    Assert.fail(Stb_Log.text());
  }
  @IsTest static void userTypes() {
    Stb_Provider p = new Stb_Provider(null);
    List<Type> types = new List<Type>{ Stb_Iface.class, Stb_Abstract.class, Stb_PrivateCtor.class, Stb_Final.class, Stb_WithInner.Nested.class, Stb_WithInner.VInner.class };
    for (Type t : types) {
      try { Object o = Test.createStub(t, p); Stb_Log.add(t + ' ok ' + (o != null)); } catch (Exception e) { Stb_Log.add(t + ' ' + Stb_Log.err(e)); }
    }
    Assert.fail(Stb_Log.text());
  }
  @IsTest static void systemTypes() {
    Stb_Provider p = new Stb_Provider(null);
    List<Type> types = new List<Type>{ String.class, Account.class, Integer.class, List<String>.class, Map<String,String>.class, Exception.class, DmlException.class, Object.class, Callable.class, StubProvider.class, Datetime.class, Schema.SObjectType.class, Queueable.class, Comparable.class };
    List<String> labels = new List<String>{ 'String', 'Account', 'Integer', 'List', 'Map', 'Exception', 'DmlException', 'Object', 'Callable', 'StubProvider', 'Datetime', 'SObjectType', 'Queueable', 'Comparable' };
    for (Integer i = 0; i < types.size(); i++) {
      try { Object o = Test.createStub(types[i], p); Stb_Log.add(labels[i] + ' ok ' + (o != null)); } catch (Exception e) { Stb_Log.add(labels[i] + ' ' + Stb_Log.err(e)); }
    }
    Assert.fail(Stb_Log.text());
  }
}
