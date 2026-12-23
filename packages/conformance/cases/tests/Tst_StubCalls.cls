@IsTest
private class Tst_StubCalls {
  @IsTest static void details() {
    Stb_Service s = (Stb_Service) Test.createStub(Stb_Service.class, new Stb_Provider('hi'));
    Stb_Log.add('r=' + s.greet('Ann', 3));
    Stb_Log.add('r=' + s.greet(null, null));
    s = (Stb_Service) Test.createStub(Stb_Service.class, new Stb_Provider(7));
    Stb_Log.add('r=' + s.count());
    s = (Stb_Service) Test.createStub(Stb_Service.class, new Stb_Provider(new List<String>{ 'a', null }));
    Stb_Log.add('r=' + s.names(null, null));
    s = (Stb_Service) Test.createStub(Stb_Service.class, new Stb_Provider(2.5));
    Stb_Log.add('r=' + s.dec());
    s = (Stb_Service) Test.createStub(Stb_Service.class, new Stb_Provider(true));
    Stb_Log.add('r=' + s.flag());
    s = (Stb_Service) Test.createStub(Stb_Service.class, new Stb_Provider(new Account(Name = 'R')));
    Stb_Log.add('r=' + s.acct(null));
    Assert.fail(Stb_Log.text());
  }
  @IsTest static void signatures() {
    Stb_Service s = (Stb_Service) Test.createStub(Stb_Service.class, new Stb_Provider(null));
    s.ping();
    Stb_Log.add('r=' + s.names(new Set<Id>(), new Map<String, Integer>{ 'a' => 1 }));
    Stb_Log.add('r=' + s.acct(new Account(Name = 'X')));
    Stb_Log.add('r=' + s.over('s'));
    Stb_Log.add('r=' + s.over(5));
    Stb_Log.add('r=' + s.anything(null));
    Stb_Log.add('r=' + s.anything(new List<Integer>{ 1, 2 }));
    Assert.fail(Stb_Log.text());
  }
  @IsTest static void nullResults() {
    Stb_Service s = (Stb_Service) Test.createStub(Stb_Service.class, new Stb_Provider(null));
    Stb_Log.add('r=' + s.greet('a', 1));
    try { Stb_Log.add('r=' + s.count()); } catch (Exception e) { Stb_Log.add(Stb_Log.err(e)); }
    try { Stb_Log.add('r=' + s.dec()); } catch (Exception e) { Stb_Log.add(Stb_Log.err(e)); }
    try { Stb_Log.add('r=' + s.flag()); } catch (Exception e) { Stb_Log.add(Stb_Log.err(e)); }
    Stb_Log.add('r=' + s.names(null, null));
    Stb_Log.add('r=' + s.acct(null));
    Assert.fail(Stb_Log.text());
  }
  @IsTest static void wrongResultType() {
    Stb_Service s = (Stb_Service) Test.createStub(Stb_Service.class, new Stb_Provider(42));
    try { Stb_Log.add('r=' + s.greet('a', 1)); } catch (Exception e) { Stb_Log.add(Stb_Log.err(e)); }
    try { Stb_Log.add('r=' + s.count()); } catch (Exception e) { Stb_Log.add(Stb_Log.err(e)); }
    s = (Stb_Service) Test.createStub(Stb_Service.class, new Stb_Provider('str'));
    try { Stb_Log.add('r=' + s.count()); } catch (Exception e) { Stb_Log.add(Stb_Log.err(e)); }
    try { s.ping(); Stb_Log.add('void ok'); } catch (Exception e) { Stb_Log.add(Stb_Log.err(e)); }
    try { Stb_Log.add('r=' + s.flag()); } catch (Exception e) { Stb_Log.add(Stb_Log.err(e)); }
    try { Stb_Log.add('r=' + s.names(null, null)); } catch (Exception e) { Stb_Log.add(Stb_Log.err(e)); }
    Assert.fail(Stb_Log.text());
  }
  @IsTest static void providerThrows() {
    Stb_Service s = (Stb_Service) Test.createStub(Stb_Service.class, new Stb_Boom());
    try { s.count(); } catch (Exception e) { Stb_Log.add(Stb_Log.err(e)); }
    Assert.fail(Stb_Log.text());
  }
  @IsTest static void staticAndNonVirtual() {
    Stb_Service s = (Stb_Service) Test.createStub(Stb_Service.class, new Stb_Provider('x'));
    Stb_Log.add(Stb_Service.stat());
    Stb_Log.add('r=' + s.nonVirtual());
    try { Stb_Log.add('r=' + (s.self() == null)); } catch (Exception e) { Stb_Log.add(Stb_Log.err(e)); }
    Stb_Log.add('r=' + (s == null));
    Stb_Log.add('r=' + (s.toString() != null));
    Stb_Log.add('r=' + (s.hashCode() == s.hashCode()));
    Assert.fail(Stb_Log.text());
  }
  @IsTest static void objectMethods() {
    Stb_Provider p = new Stb_Provider('x');
    Stb_Service s = (Stb_Service) Test.createStub(Stb_Service.class, p);
    Stb_Service t = (Stb_Service) Test.createStub(Stb_Service.class, p);
    Stb_Log.add('r=' + s.equals(s));
    Stb_Log.add('r=' + s.equals(t));
    Stb_Log.add('r=' + String.valueOf(s));
    Assert.fail(Stb_Log.text());
  }
  @IsTest static void interfaceAndAbstract() {
    Stb_Provider p = new Stb_Provider('x');
    Stb_Iface i = (Stb_Iface) Test.createStub(Stb_Iface.class, p);
    Stb_Log.add('r=' + i.hello('a'));
    Stb_Abstract a = (Stb_Abstract) Test.createStub(Stb_Abstract.class, p);
    Stb_Log.add('r=' + a.name());
    Stb_Log.add('r=' + a.other());
    Assert.fail(Stb_Log.text());
  }
}
