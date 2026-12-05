import {
  FileStoreError, getParentDirectory, normalizeFileUri,
  type FileEntry, type VirtualFileStore
} from "@windows-os/filesystem";
import {sourceExplorerPick} from "./sourceExplorerSelection";

/**
 * Source-following Explorer navigation/session state from computer.js:
 * open, history, back/forward, selection, view mode and shared file updates.
 * Full disk, search index and Recycle Bin protocols remain pending.
 */
export type ExplorerViewMode = "details" | "list" | "small-icons" | "medium-icons" | "large-icons" | "extra-large-icons" | "tiles" | "content";
export interface ExplorerState {
  path: string;
  items: FileEntry[];
  selected: string[];
  search: string;
  /** undefined=ordinary folder, null=all mounted disks, string=search scope. */
  virtualSearchScope?:string|null;
  virtualSearchOptions?:{namePattern:string|null;subfolders:boolean};
  viewMode: ExplorerViewMode;
  busy: boolean;
  error: string | null;
  canGoBack: boolean;
  canGoForward: boolean;
}

export interface ExplorerVirtualQuery {text:string;scope:string|null;namePattern?:string|null;subfolders?:boolean}
interface ExplorerHistoryEntry {path:string;query?:ExplorerVirtualQuery}

export class ExplorerSession {
  private paths: ExplorerHistoryEntry[];
  private readonly rootPath: string | null;
  private position = 0;
  private state: ExplorerState;
  private readonly listeners = new Set<(state: ExplorerState) => void>();
  private stop: (() => void) | null = null;
  private closed = false;
  private revision = 0;
  private selectionAnchor:string|null=null;

  constructor(private readonly filesystem: VirtualFileStore, path = "/", rootPath?: string, initialQuery?:ExplorerVirtualQuery) {
    const initial = normalizeFileUri(path);
    this.rootPath = rootPath ? normalizeFileUri(rootPath) : null;
    if (this.rootPath && initial !== this.rootPath && !initial.startsWith(this.rootPath + "/")) {
      throw new FileStoreError("EINVAL", "Explorer path is outside its hoisted root");
    }
    const query=initialQuery?this.validateSearchQuery(initialQuery):undefined;
    this.paths = [{path:initial,query}];
    this.state = {
      path: initial, items: [], selected: [], search: query?.text??"",
      ...this.virtualState(query), viewMode: "tiles",
      busy: false, error: null, canGoBack: false, canGoForward: false
    };

  }

  snapshot(): ExplorerState {
    return { ...this.state, items: [...this.state.items], selected: [...this.state.selected] };
  }
  subscribe(listener: (state: ExplorerState) => void): () => void {
    this.listeners.add(listener);
    return () => { this.listeners.delete(listener); };
  }
  connect(): () => void {
    if (!this.stop) this.stop = this.filesystem.subscribe(() => { void this.refresh(); });
    return () => {
      this.stop?.();
      this.stop = null;
    };
  }
  close(): void {
    this.closed = true;
    this.revision++;
    this.stop?.();
    this.stop = null;
    this.listeners.clear();
  }
  private emit(): void {
    if (this.closed) return;
    const snapshot = this.snapshot();
    for (const listener of this.listeners) listener(snapshot);
  }
  private set(patch: Partial<ExplorerState>): void {
    this.state = { ...this.state, ...patch };
    this.emit();
  }
  private history(): Pick<ExplorerState, "canGoBack" | "canGoForward"> {
    return {
      canGoBack: this.position > 0,
      canGoForward: this.position < this.paths.length - 1
    };
  }
  visible(): FileEntry[] {
    const search = this.state.search.trim().toLocaleLowerCase();
    return this.state.items.filter(item => item.name.toLocaleLowerCase().includes(search));
  }
  select(uri:string,toggle=false):void {
    this.pick(uri,{toggle});
  }
  pick(uri:string,options:{toggle?:boolean;range?:boolean;order?:readonly string[]}={}):void{
    const next=sourceExplorerPick({
      selection:this.state.selected,anchor:this.selectionAnchor,
      order:options.order??this.visible().map(item=>item.uri),path:uri,
      toggle:options.toggle,range:options.range
    });
    this.selectionAnchor=next.anchor;
    this.set({selected:next.selection});
  }
  selectPaths(paths:readonly string[]):void{
    const selected=Array.from(new Set(paths.filter(Boolean)));
    this.selectionAnchor=selected[0]??null;
    this.set({selected});
  }
  selectAll():void{this.selectPaths(this.visible().map(item=>item.uri));}
  clearSelection():void{this.selectPaths([]);}
  search(query: string): void { this.set({ search: query }); }
  /** Source openSearch replaces a current virtual query; Search Again pushes
   * a new history entry. Keep virtual scopes separate from storage paths. */
  private validateSearchQuery(query:ExplorerVirtualQuery):ExplorerVirtualQuery{
    const scope=query.scope===null?null:normalizeFileUri(query.scope);
    if(this.rootPath&&(scope===null||!(scope===this.rootPath||scope.startsWith(this.rootPath+"/"))))
      throw new FileStoreError("EINVAL","Search scope is outside the hoisted Explorer root");
    return {...query,scope};
  }
  private virtualState(query?:ExplorerVirtualQuery):Pick<ExplorerState,"virtualSearchScope"|"virtualSearchOptions">{
    return {virtualSearchScope:query?.scope,virtualSearchOptions:query?.subfolders!==undefined
      ?{namePattern:query.namePattern??null,subfolders:query.subfolders}:undefined};
  }
  searchVirtual(text:string,scope:string|null,append=false,options?:{namePattern:string|null;subfolders:boolean}):void{
    if(!text.trim()&&(options?.namePattern===null||options?.namePattern===undefined))return;
    const query=this.validateSearchQuery({text,scope,...options});
    const current=this.paths[this.position];
    if(current.query&&JSON.stringify(current.query)===JSON.stringify(query))return;
    const entry={path:this.state.path,query};
    if(current.query&&!append)this.paths[this.position]=entry;
    else{
      this.paths=[...this.paths.slice(0,this.position+1),entry];
      this.position=this.paths.length-1;
    }
    this.selectionAnchor=null;
    this.set({search:text,...this.virtualState(query),selected:[],...this.history()});
  }
  async clearVirtualSearch(computerRoot:string):Promise<void>{
    const current=this.paths[this.position];
    if(!current.query){this.search("");return;}
    const target=normalizeFileUri(current.query.scope??computerRoot);
    const previous=this.paths[this.position-1];
    if(previous&&!previous.query&&previous.path===target){
      await this.back();
    }else{
      await this.validateFolder(target);
      this.paths[this.position]={path:target};
      await this.visit(this.paths[this.position]);
    }
  }
  setViewMode(viewMode: ExplorerViewMode): void { this.set({ viewMode }); }

  async refresh(): Promise<void> {
    const version = ++this.revision;
    const path = this.state.path;
    this.set({ busy: true, error: null });
    try {
      const items = await this.filesystem.list(path);
      if (this.closed || version !== this.revision) return;
      this.set({
        items, busy: false, error: null,
        selected: this.state.selected.filter(x => items.some(item => item.uri === x)),
        ...this.history()
      });
    } catch (cause) {
      if (this.closed || version !== this.revision) return;
      this.set({ items: [], busy: false, error: cause instanceof Error ? cause.message : "Cannot read folder" });
    }
  }

  private async validateFolder(path:string):Promise<void>{
    if (this.rootPath && path !== this.rootPath && !path.startsWith(this.rootPath + "/")) {
      throw new FileStoreError("EINVAL", "Path is outside the hoisted Explorer root");
    }
    const item = await this.filesystem.stat(path);
    if (!item) throw new FileStoreError("ENOENT", "Folder not found: " + path);
    if (item.type !== "directory") throw new FileStoreError("ENOTDIR", "Not a folder: " + path);
  }
  private async visit(entry:ExplorerHistoryEntry):Promise<void>{
    this.selectionAnchor=null;
    this.set({path:entry.path,selected:[],search:entry.query?.text??"",
      ...this.virtualState(entry.query),...this.history()});
    await this.refresh();
  }
  async open(path:string,addHistory=true):Promise<void>{
    const uri=normalizeFileUri(path);
    await this.validateFolder(uri);
    if(addHistory&&(uri!==this.state.path||this.paths[this.position].query)){
      this.paths=[...this.paths.slice(0,this.position+1),{path:uri}];
      this.position=this.paths.length-1;
    }
    await this.visit({path:uri});
  }
  private async moveHistory(position:number):Promise<void>{
    if(position<0||position>=this.paths.length)return;
    const entry=this.paths[position];
    await this.validateFolder(entry.path);
    this.position=position;
    await this.visit(entry);
  }
  async back():Promise<void>{await this.moveHistory(this.position-1);}
  async forward():Promise<void>{await this.moveHistory(this.position+1);}
  async up(): Promise<void> {
    if (this.rootPath && this.state.path === this.rootPath) return;
    await this.open(getParentDirectory(this.state.path));
  }
  async createFolder(name: string): Promise<void> {
    if (!name.trim() || name === "." || name === ".." || /[/\\\0]/.test(name)) {
      throw new FileStoreError("EINVAL", "Invalid folder name");
    }
    await this.filesystem.mkdir((this.state.path === "/" ? "" : this.state.path) + "/" + name.trim());
  }
  async rename(uri: string, name: string): Promise<void> {
    if (!name.trim() || name === "." || name === ".." || /[/\\\0]/.test(name)) {
      throw new FileStoreError("EINVAL", "Invalid name");
    }
    const path = getParentDirectory(uri);
    await this.filesystem.move(uri, (path === "/" ? "" : path) + "/" + name.trim());
  }
}
