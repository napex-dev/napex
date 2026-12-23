public class Stb_Caller implements Callable {
  public Object call(String action, Map<String, Object> args) {
    System.debug('action=' + action + ' args=' + args);
    if (action == 'boom') throw new IllegalArgumentException('bad action');
    if (action == 'sum') return (Integer) args.get('a') + (Integer) args.get('b');
    return action;
  }
}
