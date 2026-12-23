public virtual class SbOvBase {
  public String run(List<SObject> rows) {
    return this.handle(rows);
  }
  public String runMap(Map<Id, SObject> rows) {
    return this.handle(rows);
  }
  protected virtual String handle(List<SObject> rows) {
    return 'base list';
  }
  protected virtual String handle(Map<Id, SObject> rows) {
    return 'base map';
  }
}
