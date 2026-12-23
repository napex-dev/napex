class Sb_WrongMap implements Sb_MapMatcher.Rec {
    public String w(Map<SObjectField, String> v) { return 'string'; }
}
System.debug(new Sb_WrongMap());
