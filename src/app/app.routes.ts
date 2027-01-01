import { Routes } from '@angular/router';
import { NotFoundComponent } from './account/not-found/not-found.component';
import { MainComponent } from './main/main.component';
import { PackageComponent } from './main/master/package/package/package.component';
import { LoginComponent } from './account/login/login.component';
import { DashboardComponent } from './main/dashboard/dashboard.component';
import { UserRegistrationComponent } from './main/user-registration/user-registration.component';
import { UserRenewalComponent } from './main/user-renewal/user-renewal.component';
import { FindMembersComponent } from './main/find-members/find-members.component';
import { FollowUpsComponent } from './main/follow-ups/follow-ups.component';
import { FollowUpComponent } from './main/follow-ups/follow-up/follow-up.component';
import { EnquiryComponent } from './main/enquiry/enquiry.component';
import { ClassScheduleComponent } from './main/class-schedule/class-schedule.component';
import { ClassBookingsComponent } from './main/class-bookings/class-bookings.component';
import { PersonalTrainingComponent } from './main/personal-training/personal-training.component';
import { TrainingPlanComponent } from './main/personal-training/training-plan/training-plan.component';
import { WorkoutsComponent } from './main/workouts/workouts.component';
import { WorkoutComponent } from './main/workouts/workout/workout.component';
import { WorkoutFormComponent } from './main/workouts/workout-form/workout-form.component';
import { DietsComponent } from './main/diets/diets.component';
import { DietComponent } from './main/diets/diet/diet.component';
import { DietFormComponent } from './main/diets/diet-form/diet-form.component';
import { BodyProgressComponent } from './main/body-progress/body-progress.component';
import { MemberProgressComponent } from './main/body-progress/member-progress/member-progress.component';
import { ExpensesComponent } from './main/expenses/expenses.component';
import { StaffComponent } from './main/staff/staff.component';
import { StaffProfileComponent } from './main/staff/staff-profile/staff-profile.component';
import { StaffFormComponent } from './main/staff/staff-form/staff-form.component';
import { StaffAttendanceComponent } from './main/staff-attendance/staff-attendance.component';
import { PayrollComponent } from './main/payroll/payroll.component';
import { PayslipComponent } from './main/payroll/payslip/payslip.component';
import { ProductsComponent } from './main/products/products.component';
import { ProductPageComponent } from './main/products/product-page/product-page.component';
import { ProductFormComponent } from './main/products/product-form/product-form.component';
import { SalesComponent } from './main/sales/sales.component';
import { SaleReceiptComponent } from './main/sales/sale-receipt/sale-receipt.component';
import { MessagesComponent } from './main/messages/messages.component';
import { CampaignsComponent } from './main/campaigns/campaigns.component';
import { RemindersComponent } from './main/reminders/reminders.component';
import { UserRolesComponent } from './main/user-roles/user-roles.component';
import { WebsiteComponent } from './main/website/website.component';
import { sellerGuard } from '../services/seller/seller.service';
import { CheckInComponent } from './main/check-in/check-in.component';
import { AttendanceHistoryComponent } from './main/attendance-history/attendance-history.component';
import { AllusersComponent } from './main/allusers/allusers.component';
import { ExportDataComponent } from './main/export-data/export-data.component';
import { MemberDetailsComponent } from './main/member-details/member-details.component';
import { SettingsComponent } from './main/settings/settings.component';
import { PrintReceiptComponent } from './main/print-receipt/print-receipt.component';
import { CanActivated } from './account/guards/auth.guard';
import { DeActivatedGuard } from './account/guards/deActivate.guard';
import { AuthGuard } from './account/guards/guardWIthInterface';
import { MembershipChangesComponent } from './main/membership-changes/membership-changes.component';
import { PaymentsComponent } from './main/payments/payments.component';
import { PendingFeesComponent } from './main/pending-fees/pending-fees.component';
import { PlannedComponent } from './main/planned/planned.component';
import { plannedModules } from '../config/planned-modules';

export const routes: Routes = [
    {
        path: '', pathMatch: 'full', loadComponent: () => import('./public/find-gym/find-gym.component').then(m => m.FindGymComponent)
    },
    {
        path: 'gyms/:city', loadComponent: () => import('./public/find-gym/find-gym.component').then(m => m.FindGymComponent)
    },
    {
        path: 'gym/:code', loadComponent: () => import('./public/gym-page/gym-page.component').then(m => m.GymPageComponent)
    },
    {
        path: 'gym/:code/login', component: LoginComponent
    },
    // Only for the seller of the application
    {
        path: 'clients/login', loadComponent: () => import('./seller/seller-login/seller-login.component').then(m => m.SellerLoginComponent)
    },
    {
        path: 'clients', canActivate: [sellerGuard], loadComponent: () => import('./seller/clients/clients.component').then(m => m.ClientsComponent)
    },
    {
        path: 'login', component: LoginComponent
    },
    {
        path: 'main',
        component: MainComponent,
        //canActivate: [CanActivated],
        // canActivate:[AuthGuard],        
        canActivateChild:[AuthGuard],
        children: [                
            {
                path: 'dashboard', component: DashboardComponent   //when we want to restrict parent as well as child the use canActivate
                 //and only if we have to restrict to child then use canActivateChild
            },
            {
                path: 'masters',
                children: [
                    {
                        path: 'package', component: PackageComponent                      
                    },
                ]
            },
            {
                path: 'registration', component: UserRegistrationComponent
                //canDeactivate: [DeActivatedGuard]   //1st way using Service
               // canDeactivate : [(comp :UserRegistrationComponent) =>{ return comp.CanExit();}]  //Another way without creating extra file or service(15 and Higher version only).
            },
            {
                path: 'renewal', component: UserRenewalComponent   //opened from the menu, no member chosen yet
            },
            {
                path: 'renewal/:userId', component: UserRenewalComponent
            },
            {
                path: 'membershipChanges', component: MembershipChangesComponent   //opened from the menu, no member chosen yet
            },
            {
                path: 'membershipChanges/:userId', component: MembershipChangesComponent
            },
            {
                path: 'searchMembers', component: FindMembersComponent
            },
            {
                path: 'enquiry', component: EnquiryComponent
            },
            {
                path: 'followUps', component: FollowUpsComponent
            },
            {
                path: 'followUps/:enquiryId', component: FollowUpComponent
            },
            {
                path: 'checkIn', component: CheckInComponent
            },
            {
                path: 'attendanceHistory', component: AttendanceHistoryComponent
            },
            {
                path: 'classSchedule', component: ClassScheduleComponent
            },
            {
                path: 'classBookings', component: ClassBookingsComponent
            },
            {
                path: 'ptSessions', component: PersonalTrainingComponent
            },
            {
                path: 'ptSessions/:planId', component: TrainingPlanComponent
            },
            {
                path: 'workoutPlans', component: WorkoutsComponent
            },
            {
                path: 'workoutPlans/new', component: WorkoutFormComponent
            },
            {
                path: 'workoutPlans/:workoutId', component: WorkoutComponent
            },
            {
                path: 'workoutPlans/:workoutId/edit', component: WorkoutFormComponent
            },
            {
                path: 'dietPlans', component: DietsComponent
            },
            {
                path: 'dietPlans/new', component: DietFormComponent
            },
            {
                path: 'dietPlans/:dietId', component: DietComponent
            },
            {
                path: 'dietPlans/:dietId/edit', component: DietFormComponent
            },
            {
                path: 'bodyProgress', component: BodyProgressComponent
            },
            {
                path: 'bodyProgress/:userId', component: MemberProgressComponent
            },
            {
                path: 'expenses', component: ExpensesComponent
            },
            {
                path: 'staff', component: StaffComponent
            },
            {
                path: 'staff/new', component: StaffFormComponent
            },
            {
                path: 'staff/:staffId', component: StaffProfileComponent
            },
            {
                path: 'staff/:staffId/edit', component: StaffFormComponent
            },
            {
                path: 'staffAttendance', component: StaffAttendanceComponent
            },
            {
                path: 'payroll', component: PayrollComponent
            },
            {
                path: 'payroll/:salaryId', component: PayslipComponent
            },
            {
                path: 'products', component: ProductsComponent
            },
            {
                path: 'products/new', component: ProductFormComponent
            },
            {
                path: 'products/:productId', component: ProductPageComponent
            },
            {
                path: 'products/:productId/edit', component: ProductFormComponent
            },
            {
                path: 'sales', component: SalesComponent
            },
            {
                path: 'sales/:saleId', component: SaleReceiptComponent
            },
            {
                path: 'messages', component: MessagesComponent
            },
            {
                path: 'campaigns', component: CampaignsComponent
            },
            {
                path: 'reminders', component: RemindersComponent
            },
            {
                path: 'userRoles', component: UserRolesComponent
            },
            {
                path: 'website', component: WebsiteComponent
            },
            {
                path: 'allUsers', component: AllusersComponent
            },
            {
                path: 'allUsers/:userId', component: MemberDetailsComponent
            },
            {
                path: 'exportData', component: ExportDataComponent
            },
            {
                path: 'setting', component: SettingsComponent
            },
            {
                path: 'payments', component: PaymentsComponent
            },
            {
                path: 'pendingFees', component: PendingFeesComponent
            },
            {
                path: 'printReceipt', component: PrintReceiptComponent   //opened from the menu, no receipt chosen yet
            },
            {
                path: 'printReceipt/:paymentId', component: PrintReceiptComponent
            },
            {
                path: 'trainerDetails', redirectTo: 'staff'   //the old page, trainers are in the staff list now
            },
            // Menu entries that are not built yet
            ...Object.entries(plannedModules).map(([path, data]) => ({ path, component: PlannedComponent, data })),
            {
                path: '**', component: NotFoundComponent
            }
        ]
    },
    {
        path: '**', component: NotFoundComponent
    }

];
