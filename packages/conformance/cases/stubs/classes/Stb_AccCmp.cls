public class Stb_AccCmp implements Comparator<Account> {
  public Integer compare(Account a, Account b) { return a.Name.compareTo(b.Name); }
}
