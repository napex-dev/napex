public virtual class Json_GetOnly {
    public String parentId;
    public String name { get; set; }
    public Boolean isChild {
        get { return String.isNotBlank(parentId); }
    }
    public String label {
        get { return label == null ? 'none' : label; }
        private set;
    }
    public Integer count { get; private set; }

    public enum Kind { ALPHA, BETA }
    public Kind kind;
    public List<Kind> kinds;
    public Map<String, Kind> kindByName;
}
