import {
  FileStoreError, getParentDirectory, normalizeFileUri, openSourceGuestZipDirectory,
  type FileEntry, type VirtualFileStore, type SourceGuestZipDirectory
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
  /** Virtual read-only ZIP namespace; never a writable VFS directory. */
  archiveRoot?:string;
  /** Shell library, not a physical filesystem path. */
  virtualLocation?:"shell:games";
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
interface ExplorerHistoryEntry {path:string;query?:ExplorerVirtualQuery;archiveRoot?:string;virtualLocation?:"shell:games"}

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
  private archive:SourceGuestZipDirectory|null=null;

  constructor(private readonly filesystem: VirtualFileStore, path = "/", rootPath?: string, initialQuery?:ExplorerVirtualQuery, initialArchive=false) {
    const initial = normalizeFileUri(path);
    this.rootPath = rootPath ? normalizeFileUri(rootPath) : null;
    if (this.rootPath && initial !== this.rootPath && !initial.startsWith(this.rootPath + "/")) {
      throw new FileStoreError("EINVAL", "Explorer path is outside its hoisted root");
    }
    if(initialArchive&&(this.rootPath||initialQuery||initial!==path))
      throw new FileStoreError("EINVAL","Invalid initial ZIP location");
    const archiveRoot=initialArchive?initial:undefined;
    const query=initialQuery?this.validateSearchQuery(initialQuery):undefined;
    this.paths = [{path:initial,query,archiveRoot}];
    this.state = {
      path: initial, archiveRoot, items: [], selected: [], search: query?.text??"",
      ...this.virtualState(query), viewMode: "tiles",
      busy: initialArchive, error: null, canGoBack: false, canGoForward: false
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
    this.archive=null;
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
  search(query: string): void { if(!this.state.virtualLocation)this.set({ search: query }); }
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
    if(this.state.virtualLocation)throw new FileStoreError("EINVAL","Games is not a filesystem search scope");
    if(this.state.archiveRoot)throw new FileStoreError("EINVAL","Archive search requires a read-only member search adapter");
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
  /** Classic forms submit a complete shell:search location, not an
   * edited instant query. Push one entry even when the scope is unchanged. */
  async openVirtualSearch(query:ExplorerVirtualQuery,computerRoot:string):Promise<void>{
    if(this.state.virtualLocation||this.state.archiveRoot)
      throw new FileStoreError("EINVAL","Search is unavailable in this virtual location");
    const validated=this.validateSearchQuery(query);
    const path=normalizeFileUri(validated.scope??computerRoot);
    await this.openLocation({path,query:validated});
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

  async refresh(): Promise<void> {await this.refreshLocation();}
  private async refreshLocation(prepared?:SourceGuestZipDirectory):Promise<void>{
    const version = ++this.revision;
    const path = this.state.path;
    if(this.state.virtualLocation){
      this.archive=null;
      this.set({items:[],selected:[],busy:false,error:null,...this.history()});
      return;
    }
    const archiveRoot=this.state.archiveRoot;
    this.archive=null;
    this.set({ busy: true, error: null });
    try {
      const archive=archiveRoot?(prepared??await openSourceGuestZipDirectory(this.filesystem,archiveRoot)):null;
      const items=archive?archive.list(path):await this.filesystem.list(path);
      if (this.closed || version !== this.revision) return;
      this.archive=archive;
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
  private async validateLocation(entry:ExplorerHistoryEntry):Promise<SourceGuestZipDirectory|undefined>{
    if(entry.virtualLocation){
      if(this.rootPath)throw new FileStoreError("EINVAL","Games is unavailable in a hoisted Explorer");
      return;
    }
    if(!entry.archiveRoot){await this.validateFolder(entry.path);return;}
    if(this.rootPath)throw new FileStoreError("EINVAL","Archives are unavailable in a hoisted Explorer");
    const archive=await openSourceGuestZipDirectory(this.filesystem,entry.archiveRoot);
    const item=archive.stat(entry.path);
    if(!item)throw new FileStoreError("ENOENT","ZIP folder not found: "+entry.path);
    if(item.type!=="directory")throw new FileStoreError("ENOTDIR","Not a ZIP folder: "+entry.path);
    return archive;
  }
  private async visit(entry:ExplorerHistoryEntry,prepared?:SourceGuestZipDirectory):Promise<void>{
    this.selectionAnchor=null;
    this.archive=null;
    // Never expose stale physical or virtual rows while crossing a ZIP boundary.
    const archiveTransition=Boolean(entry.archiveRoot||this.state.archiveRoot||entry.virtualLocation||this.state.virtualLocation);
    this.set({path:entry.path,archiveRoot:entry.archiveRoot,virtualLocation:entry.virtualLocation,selected:[],search:entry.query?.text??"", 
      ...(archiveTransition?{items:[],busy:true}:{}),
      ...this.virtualState(entry.query),...this.history()});
    await this.refreshLocation(prepared);
  }
  private async openLocation(entry:ExplorerHistoryEntry,addHistory=true):Promise<void>{
    const prepared=await this.validateLocation(entry);
    if(addHistory&&(entry.path!==this.state.path||entry.archiveRoot!==this.state.archiveRoot||entry.virtualLocation!==this.state.virtualLocation||entry.query||this.paths[this.position].query)){
      this.paths=[...this.paths.slice(0,this.position+1),entry];
      this.position=this.paths.length-1;
    }
    await this.visit(entry,prepared);
  }
  async open(path:string,addHistory=true):Promise<void>{
    const uri=normalizeFileUri(path);
    const root=this.state.archiveRoot;
    await this.openLocation({path:uri,archiveRoot:root&&(uri===root||uri.startsWith(root+"/"))?root:undefined},addHistory);
  }
  /** Preserve the backing folder for history without listing or writing it. */
  async openGames():Promise<void>{
    if(this.rootPath||this.state.archiveRoot)throw new FileStoreError("EINVAL","Games is unavailable in a hoisted or archive Explorer");
    if(this.state.virtualLocation==="shell:games")return;
    await this.openLocation({path:this.state.path,virtualLocation:"shell:games"});
  }
  /** Explicit archive dispatch; ordinary open() continues rejecting files.
   * Only the current archive namespace may resolve virtual member paths. */
  async openArchive(path:string):Promise<void>{
    if(this.state.archiveRoot||this.rootPath||this.state.virtualLocation)
      throw new FileStoreError("EINVAL","Nested or hoisted ZIP navigation is unavailable");
    const uri=normalizeFileUri(path);
    if(uri!==path)throw new FileStoreError("EINVAL","Invalid ZIP path");
    await this.openLocation({path:uri,archiveRoot:uri});
  }
  readArchiveMemberBytes(path:string):Uint8Array{
    if(!this.state.archiveRoot||!this.archive||this.closed)
      throw new FileStoreError("EINVAL","No active ZIP directory");
    return this.archive.readBytes(path);
  }
  private async moveHistory(position:number):Promise<void>{
    if(position<0||position>=this.paths.length)return;
    const entry=this.paths[position];
    const prepared=await this.validateLocation(entry);
    this.position=position;
    await this.visit(entry,prepared);
  }
  async back():Promise<void>{await this.moveHistory(this.position-1);}
  async forward():Promise<void>{await this.moveHistory(this.position+1);}
  async up(): Promise<void> {
    if(this.state.virtualLocation){await this.back();return;}
    if (this.rootPath && this.state.path === this.rootPath) return;
    await this.open(getParentDirectory(this.state.path));
  }
  async createFolder(name: string): Promise<void> {
    if(this.state.virtualSearchScope!==undefined)throw new FileStoreError("EINVAL","Search results are not a writable folder");
    if(this.state.virtualLocation)throw new FileStoreError("EINVAL","Games is not a writable folder");
    if(this.state.archiveRoot)throw new FileStoreError("EINVAL","ZIP folders are read-only");
    if (!name.trim() || name === "." || name === ".." || /[/\\\0]/.test(name)) {
      throw new FileStoreError("EINVAL", "Invalid folder name");
    }
    await this.filesystem.mkdir((this.state.path === "/" ? "" : this.state.path) + "/" + name.trim());
  }
  async rename(uri: string, name: string): Promise<void> {
    if(this.state.virtualLocation)throw new FileStoreError("EINVAL","Games is not a writable folder");
    if(this.state.archiveRoot)throw new FileStoreError("EINVAL","ZIP folders are read-only");
    if (!name.trim() || name === "." || name === ".." || /[/\\\0]/.test(name)) {
      throw new FileStoreError("EINVAL", "Invalid name");
    }
    const path = getParentDirectory(uri);
    await this.filesystem.move(uri, (path === "/" ? "" : path) + "/" + name.trim());
  }
}
