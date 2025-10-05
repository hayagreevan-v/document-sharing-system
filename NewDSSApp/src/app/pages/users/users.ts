import { Component, signal } from '@angular/core';
import { FormControl, FormGroup, FormsModule, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router, RouterOutlet } from '@angular/router';
import { BehaviorSubject, catchError, debounceTime, of, switchMap, tap } from 'rxjs';
import { Store } from '@ngxs/store';
import { DatePipe } from '@angular/common';
import { CurrentUserState } from '../../current-user/current-user.state';
import { TeamModel } from '../../models/team.model';
import { UserModel } from '../../models/user.model';
import { UserSearchModel } from '../../models/user.search.model';
import { TeamService } from '../../services/team.service';
import { UserService } from '../../services/user.service';
import { NzMessageService } from 'ng-zorro-antd/message';
import { NzButtonModule } from 'ng-zorro-antd/button';
import { NzTableModule } from 'ng-zorro-antd/table';
import { NzDividerModule } from 'ng-zorro-antd/divider';
import { NzDrawerModule } from 'ng-zorro-antd/drawer';
import { NzDatePickerModule } from 'ng-zorro-antd/date-picker';
import { NzFormModule } from 'ng-zorro-antd/form';
import { NzInputModule } from 'ng-zorro-antd/input';
import { NzSelectModule } from 'ng-zorro-antd/select';
import { passwordCheck } from '../../misc/passwordCheck';
import { confirmPasswordCheck } from '../../misc/confirmPasswordCheck';
import { UserAddModel } from '../../models/user.add.model';

interface selectInterface {
    value : any,
    view: string
}

@Component({
  selector: 'app-users',
  imports: [
	FormsModule,
	ReactiveFormsModule,
	NzButtonModule,
	NzTableModule,
	NzDividerModule,
	NzDrawerModule, NzDatePickerModule, NzFormModule, NzInputModule, NzSelectModule
],
  templateUrl: './users.html',
  styleUrl: './users.css',
})
export class Users {
	step = signal('');
	currentUser : UserModel | null = null;
	errorMessage : string | null = null;
	allUsers : UserModel[] = [];

	userSearch : UserSearchModel = new UserSearchModel("", "ascending",null,null);
	teamByList : selectInterface[] =[];

	drawerDisabled = signal(false);
	editUser = new UserModel();


	userSearchSubject = new BehaviorSubject<UserSearchModel>(this.userSearch);

	drawer = false;
	openDrawer(): void {
    	this.drawer = true;
  	}

  	closeDrawer(): void {
    	this.drawer = false;
  	}
	

	roleList : selectInterface[] = [
		{value : null, view : "All"},
		{value : 'Admin', view : 'Admin'},
		{value : 'User', view : 'User'}
	]


	constructor(
		private userService : UserService, 
		private teamService: TeamService, 
		private alert : NzMessageService, 
		private router : Router, 
		private store : Store
	)
		{
		this.store.select(CurrentUserState.getUser).subscribe({
			next : (data:any) => {
				this.currentUser = data;
			}
		})
		if(this.currentUser==null){
			userService.getCurrentUserDetails().subscribe({
      			next : (data: UserModel | null) => {
        			this.currentUser = data;
        			if(this.currentUser==null){
						this.errorMessage = "User not Logged in!";
						return;
					}
					this.loadTeams();;
      			}
    		});
    	}else{
			this.loadTeams();
		}
		this.userSearchSubject.next(this.userSearch);
	}
	loadTeams () {
		this.teamService.getAllTeams(this.currentUser as UserModel)
			.subscribe((res : any) => {
				this.teamByList =[];
				this.teamByList.push({value : null, view: "All"});
				res.data.forEach((t: TeamModel) => {
					this.teamByList.push({value: t.id, view: `${t.name} (${t.id})`})
				});
			});
	}

	getAllUsers(){
		this.userService.getAllUsers().subscribe({
			next : (data : any) =>{
				this.allUsers = data;
				console.log(this.allUsers);
			}
		})
	}

	onDelete(id : string){
		this.userService.deleteUserById(id).subscribe({
			next : (data : any) => {
				console.log(`Deleted ${data.data.name} (${data.data.email})`);
				this.alert.success(`Deleted ${data.data.name} (${data.data.email})`,{nzDuration: 3000});
				// this.getAllUsers();
				this.userService.getByFilter(this.userSearch).pipe(
					catchError((err)=>{
						console.error('API error:', err);
						if(err.error.errors){
							this.errorMessage = err.error.errors.message;
							this.alert.error(err.error.errors.message,{nzDuration:2000})
						}
				// Return empty result or fallback
						return of({ data: [] });
					})
				).subscribe({
					next: (res:any) => {
						console.log(res);
						this.allUsers = res.data;
						console.log(this.allUsers);
					},
					error : (err) =>{
						console.log(err);
					}
				})
			}
		})
	}
	
	onRevoke(id : string){
		this.userService.revokeUserById(id).subscribe({
			next : (data : any) =>{
				console.log(`Restored ${data.data.name} (${data.data.email})`);
				this.alert.success(`Restored ${data.data.name} (${data.data.email})`,{nzDuration: 3000});
				this.userSearchSubject.next(this.userSearch);
			}
		})
	}

	// openDeleteDialog(message : string, id : string){
	// 	this.dialog.open(Dialog,{
	// 	  data : {
	// 		message : `Want to delete ${message}`, 
	// 		onAccept : () => {
	// 				this.onDelete(id);
	// 			}
	// 		}
	// 	})
	// }

	handleEdit(id : string){
		this.router.navigate(['users','edit',id]);
	}

	get fc() : any {
		return this.validateForm.controls;
	}
	handleAdd(){
		let newUser = new UserAddModel(this.fc.name.value, this.fc.role.value, this.fc.email.value,this.fc.teamId.value,this.fc.password.value as string);
		this.userService.addUser(newUser).subscribe({
				next : (res : any) =>{
					this.editUser = res.data;
					this.drawerDisabled.set(true);
					// this.action.set('Edit');
					// this.newPassword = null;
					this.alert.success("User Added successfully!", {nzDuration: 3000});
					this.closeDrawer();
				}
			});
	}

	onValueChange(){
		this.userSearchSubject.next(this.userSearch);
	}

	ngOnInit(){
		this.userSearchSubject.pipe(
			  debounceTime(500),
			  tap(()=> {console.log("API Called")}),
			  switchMap((query : UserSearchModel) => this.userService.getByFilter(query).pipe(
				catchError((err)=>{
				console.error('API error:', err);
				if(err.error.errors){
				  this.errorMessage = err.error.errors.message;
				  this.alert.error(err.error.errors.message,{nzDuration:2000})
				}
				// Return empty result or fallback
		
				return of({ data:  []  });
				} )
			  ))
			).subscribe({
			  next: (res:any) => {
				console.log(res);
				this.allUsers = res.data;
				console.log(this.allUsers);
			  },
			  error : (err) =>{
				console.log(err);
			  }
			})
	}

	validateForm = new FormGroup({
		name : new FormControl(null,[Validators.required]),
		role : new FormControl("User",[Validators.required]),
		teamId : new FormControl(null,[Validators.required]),
		email : new FormControl(null,[Validators.required,Validators.email]),
		password : new FormControl(null,[Validators.required,passwordCheck()]),
		confirmPassword : new FormControl(null,[Validators.required]),
	},[confirmPasswordCheck()]);
	
}
