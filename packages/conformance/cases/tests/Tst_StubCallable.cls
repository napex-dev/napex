@IsTest
private class Tst_StubCallable {
  @IsTest static void callableStub() {
    Callable c = (Callable) Test.createStub(Callable.class, new Stb_Provider('r'));
    Stb_Log.add('r=' + c.call('act', new Map<String, Object>{ 'a' => 1 }));
    Stb_Log.add('r=' + c.call(null, null));
    Assert.fail(Stb_Log.text());
  }
  @IsTest static void comparatorStub() {
    Comparator<Integer> c = (Comparator<Integer>) Test.createStub(Comparator<Integer>.class, new Stb_Provider(0));
    List<Integer> l = new List<Integer>{ 3, 1, 2 };
    l.sort(c);
    Stb_Log.add('r=' + l);
    Assert.fail(Stb_Log.text());
  }
}
