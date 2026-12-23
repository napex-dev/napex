public class Stb_Provider implements StubProvider {
  public Object result;
  public Stb_Provider(Object result) { this.result = result; }
  public Object handleMethodCall(Object stubbedObject, String stubbedMethodName, Type returnType, List<Type> listOfParamTypes, List<String> listOfParamNames, List<Object> listOfArgs) {
    Stb_Log.add('method=' + stubbedMethodName);
    Stb_Log.add('returns=' + returnType);
    Stb_Log.add('types=' + listOfParamTypes);
    Stb_Log.add('names=' + listOfParamNames);
    Stb_Log.add('args=' + listOfArgs);
    Stb_Log.add('self=' + (stubbedObject != null));
    return result;
  }
}
