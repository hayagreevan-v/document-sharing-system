import { Component, signal } from '@angular/core';
import { FormControl } from '@angular/forms';
import { BehaviorSubject, catchError, debounceTime, map, Observable, of, startWith, switchMap, tap } from 'rxjs';
import { DocumentDetailsModel } from '../../models/document.details.model';
import { DocumentModel } from '../../models/document.model';
import { DocumentSearchModel } from '../../models/document.search.model';
import { TeamModel } from '../../models/team.model';
import { UserModel } from '../../models/user.model';
import { DocumentService } from '../../services/document.service';
import { TeamService } from '../../services/team.service';
import { UserService } from '../../services/user.service';
import { CurrentUserState } from '../../current-user/current-user.state';
import { Store } from '@ngxs/store';
import { NzDividerModule } from 'ng-zorro-antd/divider';
import { NzTableModule } from 'ng-zorro-antd/table';
import { DatePipe } from '@angular/common';
import { NzPaginationModule } from 'ng-zorro-antd/pagination';


@Component({
	selector: 'app-documents',
	imports: [NzDividerModule, NzTableModule,NzPaginationModule,DatePipe],
	templateUrl: './documents.html',
	styleUrl: './documents.css'
})
export class Documents {

	errorMessage: string = "";
	documents: DocumentModel[] = [];
	currentUser: UserModel | null = null;
	documentSearch: DocumentSearchModel = new DocumentSearchModel();


	documentFilterSubject = new BehaviorSubject<DocumentSearchModel>(this.documentSearch);

	sortByList: selectInterface[] = [
		{ value: 'id', view: 'Id' },
		{ value: 'originalFileName', view: 'File Name' },
		{ value: 'createdByUserName', view: 'Created By User' },
		{ value: 'lastUpdatedByUserName', view: 'Last Updated By User' },
		{ value: 'createdAt', view: 'Created Time' },
		{ value: 'lastUpdatedAt', view: 'Last Updated Time' }
	]

	createdByUsersList: selectInterface[] = [];
	teamByList: selectInterface[] = [];

	constructor(
		private userService: UserService,
		private documentService: DocumentService,
		private teamService: TeamService,
		private store: Store
	) {

		this.documentSearch.SortOrder = "descending";
		this.documentSearch.SortBy = 'createdAt';
		this.documentSearch.pageNo = 1;
		this.documentSearch.pageSize = 10;

		this.store.select(CurrentUserState.getUser).subscribe((user) => {
			this.currentUser = user;
		})
		if (this.currentUser == null) {
			userService.getCurrentUserDetails().subscribe({
				next: (data: UserModel | null) => {
					this.currentUser = data;
					if (this.currentUser == null) {
						this.errorMessage = "User not Logged in!";
						return;
					}
					this.loadList();
				}
			});
		}
		else {
			this.loadList();
		}


		this.documentFilterSubject.next(this.documentSearch);
	}

	loadList() {
		this.teamService.getAllTeams(this.currentUser as UserModel)
			.subscribe((res: any) => {
				this.teamByList = [];
				res.data.forEach((t: TeamModel) => {
					this.teamByList.push({ value: t.id, view: `${t.name} (${t.id})` })
				});
			});
		this.userService.getAllUsers()
			.subscribe((data: any) => {
				this.createdByUsersList = data.map((u: any) => ({
					value: u.email,
					view: `${u.name} (${u.email})`
				}));
				// console.log(this.createdByUsersList);
			});
	}

	onValueChange() {
		if (this.documentSearch.searchByCreatedUserEmail === '') {
			this.documentSearch.searchByCreatedUserEmail = null;
		}
		if (this.documentSearch.searchByCreatedTime === '') {
			this.documentSearch.searchByCreatedTime = null;
		}
		this.documentSearch.pageNo = 1;
		this.documentFilterSubject.next(this.documentSearch);
		console.log(this.documentSearch);
	}

	onPageIndexChange(e : any) {
		console.log(e);
		this.documentSearch.pageNo = e;
		this.documentFilterSubject.next(this.documentSearch);
	}
	onPageSizeChange(e : any) {
		console.log(e);
		this.documentSearch.pageSize = e;
		this.documentFilterSubject.next(this.documentSearch);
	}

	onDateChange(date: Date) {
		this.documentSearch.searchByCreatedTime = date ? date.toISOString() : null;
		this.onValueChange();
	}
	clearDate() {
		this.documentSearch.searchByCreatedTime = null;
		this.onValueChange();
	}


	total = 0;
	ngOnInit() {
		this.documentFilterSubject.pipe(
			debounceTime(500),
			tap(() => { console.log("API Called") }),
			switchMap((query: DocumentSearchModel) => this.documentService.getByFilter(this.currentUser as UserModel, query).pipe(
				catchError((err) => {
					console.error('API error:', err);
					if (err.error.errors) {
						this.errorMessage = err.error.errors.message;
						//   this.snackbar.open(err.error.errors.message,undefined,{duration:2000})
					}
					// Return empty result or fallback

					return of({ data: [] , pagination: { totalRecords: 0 } });
				})
			))
		).subscribe({
			next: (res: any) => {
				this.documents = [];
				res.data.forEach((doc: any) => {
					this.documents.push(DocumentModel.fromData(doc));
				});
				this.total = res?.pagination?.totalRecords ?? 0;
				console.log(res);
						console.log(this.documentSearch);
						// console.log(this.total);
			},
			error: (err) => {
				console.log(err);
			}
		})
	}
}

